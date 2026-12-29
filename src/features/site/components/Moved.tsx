'use client';

// An address that only looks like its page's own: a player who has left the team, an id without a
// capital letter, a day in the middle of a page of days. The page is kept between visits and cannot
// answer with a clean redirect (Next writes the address of its first one twice), so the browser goes on
// by itself.

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function Moved({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(to, { scroll: false }); }, [router, to]);
  return null;
}
