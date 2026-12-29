'use client';

// The link to a match, laid over its whole row. Its page is asked for when a hand or the keyboard is
// on it, not for every row on the screen: a schedule shows dozens.

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function MatchLink({ href, label, className, children }: { href: string; label?: string; className?: string; children?: React.ReactNode }) {
  const router = useRouter();
  const ask = () => router.prefetch(href);
  return <Link href={href} prefetch={false} scroll={false} onPointerEnter={ask} onFocus={ask} onTouchStart={ask} aria-label={label} className={className}>{children}</Link>;
}
