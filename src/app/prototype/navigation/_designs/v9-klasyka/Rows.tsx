'use client';

// Small helpers of the page's selectors. Until WP-80 this file drew the second row under the header
// (Statystyki's categories with their menus and arrows, Tabela's stages on a phone); the folder tabs
// that the frame draws above the page (Selectors.tsx, PageTabs) took its place.

import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useSeason } from '../../_shared/context';
import { categories, type Category } from './model';

/** Keeps the chosen item of a strip in view, in its middle; the first time without motion. */
export function useCentered(ref: React.RefObject<HTMLElement>, key: string) {
  const smooth = useRef(false);
  useLayoutEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el) return;
    const left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    box.scrollTo({ left, behavior: smooth.current ? 'smooth' : 'auto' });
    smooth.current = true;
  }, [ref, key]);
}

/** Statystyki's categories, each with its pages. */
export function useStatsCategories(): Category[] {
  const season = useSeason();
  const t = useTranslations('v9');
  return useMemo(() => categories(season, t), [season, t]);
}
