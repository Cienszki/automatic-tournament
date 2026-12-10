'use client';

// The travelling word. Every word that can stand in more than one spot (the list, the children, the
// title, a search result) carries `data-w="<key>"` and, while it is the visible one, `data-on`. When
// `token` changes, the rectangle of every visible word is read before the DOM changes; afterwards
// the word that is visible under the same key is moved from the old rectangle to its new one. Words
// are set with line-height 1 and letter-spacing in em, so the scale is exact. A move that starts in
// the middle of another starts from where the word is drawn now (getBoundingClientRect includes the
// running transform), so a fast second click never waits.

import React from 'react';

interface Box { x: number; y: number; h: number }
type Snapshot = Map<string, Box> | null;

const EASE = 'cubic-bezier(.22,.9,.24,1)';

export class Flip extends React.Component<{ token: string; reduced: boolean; children: React.ReactNode }> {
  private root = React.createRef<HTMLDivElement>();

  getSnapshotBeforeUpdate(prev: { token: string }): Snapshot {
    if (prev.token === this.props.token || !this.root.current) return null;
    const out = new Map<string, Box>();
    this.root.current.querySelectorAll<HTMLElement>('[data-w][data-on]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) out.set(el.dataset.w!, { x: r.left, y: r.top, h: r.height });
    });
    return out;
  }

  componentDidUpdate(_: unknown, __: unknown, before: Snapshot): void {
    if (!before || !this.root.current || this.props.reduced) return;
    this.root.current.querySelectorAll<HTMLElement>('[data-w][data-on]').forEach((el) => {
      const from = before.get(el.dataset.w!);
      if (!from) return;
      el.getAnimations().forEach((a) => a.cancel());
      const r = el.getBoundingClientRect();
      if (!r.height) return;
      const s = from.h / r.height;
      const dx = from.x - r.left;
      const dy = from.y - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.01) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: EASE });
    });
  }

  render() {
    return <div ref={this.root} className="contents">{this.props.children}</div>;
  }
}
