// Screens are live components whose Tailwind classes (`lg:…`) ask how wide the window is, but a
// design puts them in panes. This script rewrites, in the page's own style sheets, every width-only
// media rule into two: the same rule for everything outside a `.pane`, and a container rule for what
// is inside one. `sm: md: lg: xl: 2xl: max-lg:` then mean the pane's width there. It runs before the
// first paint and again for style sheets that arrive later. Plain JavaScript, kept small: it is
// inlined into the HTML.

export const CQ_SCRIPT = `(function(){
if(window.__paneCss)return;window.__paneCss=1;
var WIDTH=/^(not all and )?(\((?:min|max)-width: ?[\d.]+(?:px|rem|em)\))( and \((?:min|max)-width: ?[\d.]+(?:px|rem|em)\))*$/;
var PSEUDO=/::|:(?:before|after|first-line|first-letter)\b/;
function split(sel){var out=[],d=0,s='';for(var i=0;i<sel.length;i++){var c=sel[i];if(c==='\\'){s+=c+sel[++i];continue}if(c==='('||c==='[')d++;if(c===')'||c===']')d--;if(c===','&&!d){out.push(s);s=''}else s+=c}out.push(s);return out}
function outside(sel){return split(sel).map(function(x){x=x.trim();var m=x.match(PSEUDO);var at=m&&x[m.index-1]!=='\\'?m.index:x.length;return x.slice(0,at)+':not(:where(.pane *))'+x.slice(at)}).join(',')}
function inside(sel){return split(sel).map(function(x){return ':where(.pane) '+x.trim()}).join(',')}
function plain(list){for(var i=0;i<list.length;i++)if(!(list[i] instanceof CSSStyleRule))return false;return true}
function walk(parent){var rules;try{rules=parent.cssRules}catch(e){return}if(!rules)return;
for(var i=rules.length-1;i>=0;i--){var r=rules[i];
if(r instanceof CSSMediaRule){var q=r.media.mediaText;if(!WIDTH.test(q)||!plain(r.cssRules))continue;
var a='',b='';for(var j=0;j<r.cssRules.length;j++){var s=r.cssRules[j];var body='{'+s.style.cssText+'}';a+=outside(s.selectorText)+body;b+=inside(s.selectorText)+body}
var cond=q.indexOf('not all and ')===0?'not '+q.slice(12):q;
try{parent.insertRule('@container pane '+cond+'{'+b+'}',i+1);parent.deleteRule(i);parent.insertRule('@media '+q+'{'+a+'}',i)}catch(e){}
}else if(r.cssRules&&!(r instanceof CSSStyleRule))walk(r)}}
function all(){for(var i=0;i<document.styleSheets.length;i++){var s=document.styleSheets[i];if(s.__pane)continue;var ok=true;try{ok=!!s.cssRules}catch(e){ok=false}if(!ok)continue;s.__pane=1;walk(s)}}
all();
new MutationObserver(function(list){for(var i=0;i<list.length;i++)for(var j=0;j<list[i].addedNodes.length;j++){var n=list[i].addedNodes[j];if(n.nodeName==='STYLE'){all()}else if(n.nodeName==='LINK'&&n.rel==='stylesheet'){n.addEventListener('load',all);all()}}}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',all);
})();`;
