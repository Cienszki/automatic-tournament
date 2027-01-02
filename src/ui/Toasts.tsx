'use client';

// The toasts of every page, loaded with the first one (WP-11): most visits never show any. The toast
// waits in `useToast`'s memory, so the one that started the loading is shown too.

import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

const Toaster = dynamic(() => import('@/components/ui/toaster').then((m) => m.Toaster), { ssr: false });

export function Toasts() {
  const { toasts } = useToast();
  const shown = useRef(false);
  if (toasts.length > 0) shown.current = true;
  return shown.current ? <Toaster /> : null;
}
