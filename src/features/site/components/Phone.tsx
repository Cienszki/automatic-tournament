'use client';

// The phone's stand-in (under 1024 px) until WP-09h builds the navigation the owner chooses from
// WP-89's prototypes (NAVIGATION.md section 7): the prototype's top bar (Start, search, the account)
// and a tab bar with every place, the same words as the rail. Nothing floats over the content (no
// live pill); every target is at least 44 px. Kept small on purpose.

import Link from 'next/link';
import { Search, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ResizedImage } from '@/ui/resized-image';
import { isBuilt } from '../domain/redirects';
import { AccountItem } from './Account';
import { useFrame } from './frame-context';
import { PlaceIcon } from './icons';

export function PhoneTop() {
  const { data, model, href, setSearchOpen } = useFrame();
  const t = useTranslations('site');
  return (
    <div className="site-topbar">
      <Link href={href(model.home.place)} prefetch={false} aria-label={t('rail.start', { name: data.name })}
        aria-current={model.home.current ? 'page' : undefined} className="site-toplogo">
        {data.logos.inline ? <ResizedImage source={data.logos.inline} alt="" height={22} decoding="async" className="site-toplogo-img" />
          : data.logos.organizer ? <ResizedImage source={data.logos.organizer} alt="" width={32} height={32} decoding="async" className="site-toplogo-mark" />
          : <><Trophy className="h-5 w-5 shrink-0" aria-hidden /><b className="site-topname">{data.name}</b></>}
      </Link>
      <span className="ml-auto" />
      <button type="button" onClick={() => setSearchOpen(true)} aria-label={t('search.open')} className="site-topbtn">
        <span className="site-slot"><Search className="h-5 w-5" aria-hidden /></span>
      </button>
      <AccountItem placement="phone" />
    </div>
  );
}

export function TabBar() {
  const { model, href } = useFrame();
  const t = useTranslations('site');
  return (
    <nav aria-label={t('rail.label')} className="site-tabbar-in" style={{ gridTemplateColumns: `repeat(${model.places.length}, minmax(48px, 1fr))` }}>
      {model.places.map((p) => (
        <Link key={p.id} href={href(p.place)} prefetch={isBuilt(p.place) ? undefined : false} aria-current={p.current ? 'page' : undefined} className="site-tab-item">
          <PlaceIcon word={p.id} dot={p.dot} size={21} />
          <span className="site-tab-word">{t(`words.${p.name}`)}</span>
        </Link>
      ))}
    </nav>
  );
}
