'use client';

// Side navigation 4, "Drzewo": a full tree, like a documentation sidebar. Every place opens with its
// chevron to its items (Terminarz to its stages and their rounds, Tabele to groups, Drużyny to teams,
// Statystyki to categories and their pages); several branches stay open at once, and thin guides
// show the depth. The current place's branch is open on arrival.

import { ChevronRight, ChevronsDownUp, ChevronsUpDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { Account, cn, defineSide, Dot, groupsOf, HomeLogo, LiveElement, PlaceIcon, PlaceLink, TeamCrest, type NavItem, type NavigationModel, type Place } from '../kit';

interface Node { key: string; label: string; place?: Place; current: boolean; item?: NavItem; children: Node[] }

const leaf = (x: NavItem): Node => ({ key: x.key, label: x.label, place: x.place, current: x.current, item: x, children: (x.children?.length ?? 0) > 1 ? x.children!.map(leaf) : [] });

function nodesOf(id: string, items: NavItem[]): Node[] {
  if (id !== 'schedule') return items.map(leaf);
  const groups = groupsOf(items);
  if (groups.length < 2) return items.map(leaf);
  return groups.map((g) => ({ key: `g:${g.name}`, label: g.name, current: g.items.some((x) => x.current), children: g.items.map(leaf) }));
}

const hasCurrent = (n: Node): boolean => n.current || n.children.some(hasCurrent);

function Branch({ node, open, toggle, depth }: { node: Node; open: Set<string>; toggle: (k: string) => void; depth: number }) {
  const shown = open.has(node.key);
  const x = node.item;
  const label = (
    <>
      {x?.team !== undefined && x?.team !== null && <TeamCrest team={x.team} size={18} />}
      {x?.color && <span aria-hidden className="w-2 h-2 rotate-45 shrink-0" style={{ background: x.color }} />}
      <span className="min-w-0 flex-1 truncate">{node.label}</span>
      {x?.live && <span aria-hidden className="nav-live-dot w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
      {x?.mine && <Dot />}
    </>
  );
  return (
    <li>
      <div className="v10-tree-row">
        {node.children.length > 0
          ? <button type="button" aria-expanded={shown} aria-label={shown ? 'Zwiń' : 'Rozwiń'} onClick={() => toggle(node.key)} className="v10-tree-chev"><ChevronRight className={cn('w-3.5 h-3.5 transition-transform', shown && 'rotate-90')} aria-hidden /></button>
          : <span className="v10-tree-chev" aria-hidden />}
        {node.place
          ? <PlaceLink to={node.place} title={x?.sub || node.label} aria-current={node.current ? 'page' : undefined} className="v10-tree-link">{label}</PlaceLink>
          : <button type="button" onClick={() => toggle(node.key)} className="v10-tree-link v10-tree-group">{label}</button>}
      </div>
      {shown && node.children.length > 0 && (
        <ul className="v10-tree-guide">{node.children.map((c) => <Branch key={c.key} node={c} open={open} toggle={toggle} depth={depth + 1} />)}</ul>
      )}
    </li>
  );
}

function TreeSide({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const trees = model.places.map((p) => ({ p, nodes: nodesOf(p.id, p.items) }));
  const openOnArrival = () => {
    const keys = new Set<string>();
    const walk = (n: Node) => { if (n.children.length && hasCurrent(n)) { keys.add(n.key); n.children.forEach(walk); } };
    for (const { p, nodes } of trees) if (p.current) { keys.add(`p:${p.id}`); nodes.forEach(walk); }
    return keys;
  };
  const [open, setOpen] = useState<Set<string>>(openOnArrival);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setOpen((was) => new Set([...was, ...openOnArrival()])); }, [model.here]);
  const toggle = (k: string) => setOpen((was) => { const next = new Set(was); if (next.has(k)) next.delete(k); else next.add(k); return next; });
  const all = () => {
    const keys = new Set<string>();
    const walk = (n: Node) => { if (n.children.length) { keys.add(n.key); n.children.forEach(walk); } };
    for (const { p, nodes } of trees) if (nodes.length) { keys.add(`p:${p.id}`); nodes.forEach(walk); }
    setOpen(keys);
  };
  return (
    <nav aria-label={t('phone.tabs')} className="v10-list flex flex-col">
      <div className="shrink-0 flex items-center gap-2 h-16 pl-5 pr-3"><HomeLogo height={22} className="min-w-0 flex-1" /></div>
      <div className="shrink-0 flex items-center gap-1 px-3 pb-2">
        <button type="button" onClick={model.search.open} className="v10-search flex-1"><Search className="w-4 h-4" aria-hidden /><span className="flex-1 text-left">{t('side.search')}</span><kbd className="v10-key">/</kbd></button>
        <button type="button" onClick={all} title="Rozwiń wszystko" aria-label="Rozwiń wszystko" className="v10-icon"><ChevronsUpDown className="w-4 h-4" aria-hidden /></button>
        <button type="button" onClick={() => setOpen(new Set())} title="Zwiń wszystko" aria-label="Zwiń wszystko" className="v10-icon"><ChevronsDownUp className="w-4 h-4" aria-hidden /></button>
      </div>
      <ul className="flex-1 min-h-0 overflow-y-auto nav-scroll px-2 pb-4 grid content-start">
        {trees.map(({ p, nodes }) => {
          const key = `p:${p.id}`;
          const shown = open.has(key);
          return (
            <li key={p.id}>
              <div className="v10-tree-row v10-tree-top">
                {nodes.length > 0
                  ? <button type="button" aria-expanded={shown} aria-label={shown ? 'Zwiń' : 'Rozwiń'} onClick={() => toggle(key)} className="v10-tree-chev"><ChevronRight className={cn('w-3.5 h-3.5 transition-transform', shown && 'rotate-90')} aria-hidden /></button>
                  : <span className="v10-tree-chev" aria-hidden />}
                <PlaceLink to={p.place} aria-current={p.current ? 'page' : undefined} className="v10-tree-link v10-tree-place"><PlaceIcon entry={p} size={16} /><span className="min-w-0 flex-1 truncate">{p.label}</span></PlaceLink>
              </div>
              {shown && nodes.length > 0 && <ul className="v10-tree-guide">{nodes.map((n) => <Branch key={n.key} node={n} open={open} toggle={toggle} depth={1} />)}</ul>}
            </li>
          );
        })}
      </ul>
      <div className="v10-bottom shrink-0 grid gap-2 py-3 px-3">
        <LiveElement live={model.live} align="beside" className="w-full justify-center" />
        <Account align="beside" wide />
      </div>
    </nav>
  );
}

export default defineSide({ name: 'Drzewo', width: 288, folded: 288, Component: TreeSide });
