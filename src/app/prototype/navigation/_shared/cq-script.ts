// Screens are live components whose Tailwind classes (`lg:…`) ask how wide the window is, but a
// design puts them in panes. This script rewrites, in the page's own style sheets, every width-only
// media rule into two: the same rule for everything outside a `.pane`, and a container rule for what
// is inside one. `sm: md: lg: xl: 2xl: max-lg:` then mean the pane's width there. It runs before the
// first paint and again for style sheets that arrive later. The function is inlined into the HTML as
// text, so it may use nothing from outside itself.

function paneCss(): void {
  const w = window as unknown as { __paneCss?: boolean };
  if (w.__paneCss) return;
  w.__paneCss = true;
  const WIDTH = /^(?:not all and )?\((?:min|max)-width: ?[\d.]+(?:px|rem|em)\)(?: and \((?:min|max)-width: ?[\d.]+(?:px|rem|em)\))*$/;
  const PSEUDO = /::|:(?:before|after|first-line|first-letter)\b/;
  const BACKSLASH = String.fromCharCode(92);
  const split = (selector: string): string[] => {
    const out: string[] = [];
    let depth = 0;
    let part = '';
    for (let i = 0; i < selector.length; i++) {
      const c = selector[i];
      if (c === BACKSLASH) { part += c + selector[++i]; continue; }
      if (c === '(' || c === '[') depth++;
      if (c === ')' || c === ']') depth--;
      if (c === ',' && depth === 0) { out.push(part.trim()); part = ''; } else part += c;
    }
    out.push(part.trim());
    return out;
  };
  const outside = (selector: string) => split(selector).map((x) => {
    const m = PSEUDO.exec(x);
    const at = m && x[m.index - 1] !== BACKSLASH ? m.index : x.length;
    return `${x.slice(0, at)}:not(:where(.pane *))${x.slice(at)}`;
  }).join(',');
  const inside = (selector: string) => split(selector).map((x) => `:where(.pane) ${x}`).join(',');
  const rewrite = (parent: CSSStyleSheet | CSSGroupingRule, i: number, rule: CSSMediaRule): void => {
    const query = rule.media.mediaText;
    if (!WIDTH.test(query)) return;
    let a = '';
    let b = '';
    for (const r of Array.from(rule.cssRules)) {
      if (!(r instanceof CSSStyleRule)) return;
      const body = `{${r.style.cssText}}`;
      a += outside(r.selectorText) + body;
      b += inside(r.selectorText) + body;
    }
    const condition = query.indexOf('not all and ') === 0 ? `not ${query.slice(12)}` : query;
    try {
      parent.insertRule(`@container pane ${condition}{${b}}`, i + 1);
      parent.deleteRule(i);
      parent.insertRule(`@media ${query}{${a}}`, i);
    } catch { /* a selector this browser refuses stays as it was */ }
  };
  const walk = (parent: CSSStyleSheet | CSSGroupingRule): void => {
    for (let i = parent.cssRules.length - 1; i >= 0; i--) {
      const rule = parent.cssRules[i];
      if (rule instanceof CSSMediaRule) rewrite(parent, i, rule);
      else if (rule instanceof CSSGroupingRule && !(rule instanceof CSSStyleRule)) walk(rule);
    }
  };
  const done = new WeakSet<CSSStyleSheet>();
  const all = (): void => {
    for (const sheet of Array.from(document.styleSheets)) {
      if (done.has(sheet)) continue;
      // A style sheet of another origin, or one still loading, cannot be read.
      let readable = true;
      try { readable = !!sheet.cssRules; } catch { readable = false; }
      if (!readable) continue;
      done.add(sheet);
      walk(sheet);
    }
  };
  all();
  new MutationObserver((list) => {
    for (const change of list) {
      for (const node of Array.from(change.addedNodes)) {
        if (node.nodeName === 'STYLE') all();
        else if (node instanceof HTMLLinkElement && node.rel === 'stylesheet') { node.addEventListener('load', all); all(); }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', all);
}

export const CQ_SCRIPT = `(${paneCss.toString()})();`;
