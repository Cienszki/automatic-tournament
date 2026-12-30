// The place over a bracket's final: a cup in outline until there is a champion, then its crest and the winner's mark.

import { useTranslations } from 'next-intl';
import { Winner } from '@/ui/Winner';
import { TeamLogo, type LogoTeam } from '@/ui/TeamLogo';

export function Summit({ team }: { team: LogoTeam | null }) {
  const t = useTranslations('tables');
  if (team) return <><span className="bk-crest" role="img" aria-label={t('champion', { team: team.name })}><TeamLogo team={team} /></span><Winner>{t('winner')}</Winner></>;
  return (
    <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" className="bk-cup">
      <path d="M15 7h18v11c0 6.5-3.6 11-9 11s-9-4.5-9-11V7Z" />
      <path d="M15 11H8.5c0 6.4 2.7 10.4 7.6 11.3M33 11h6.5c0 6.4-2.7 10.4-7.6 11.3" />
      <path d="M24 29v6M18.5 41c0-3.6 2.2-6 5.5-6s5.5 2.4 5.5 6M15.5 41h17" />
    </svg>
  );
}
