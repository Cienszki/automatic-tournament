// The two drawings of Tabela on their pages: the Swiss chart and the bracket (the playoffs', or the
// LAN's four teams). Both take exactly what the window leaves them.

import { useTranslations } from 'next-intl';
import { plainSwiss } from '../domain/chart';
import type { FormatPreview } from '../domain/preview';
import { chartable, type TablesView } from '../domain/view';
import { Bracket } from './Bracket';
import { SwissChart } from './SwissChart';
import { PageTitle, Preview } from './TablesScreen';
import './tables.css';

export function SwissScreen({ view, preview }: { view: TablesView; preview: FormatPreview }) {
  const t = useTranslations('tables');
  const title = <PageTitle>{t('sections.swiss')}</PageTitle>;
  if (!view.drawn) return <div className="tb">{title}<Preview preview={preview} /></div>;
  return <div className="tb-draw">{title}<SwissChart view={view.schedule} input={chartable(view) ? view.qualifier.view : plainSwiss(view.schedule.season)} /></div>;
}

export function BracketScreen({ view }: { view: TablesView }) {
  const t = useTranslations('tables');
  const title = <PageTitle>{t(view.shape.lan ? 'lines.lan' : 'playoffs')}</PageTitle>;
  if (!view.bracket.length) return <div className="tb">{title}<p className="tb-none">{t('noBracket')}</p></div>;
  return <div className="tb-draw">{title}<Bracket view={view.schedule} matches={view.bracket} champion={view.champion} {...(view.shape.lan ? { qualifier: view.qualifier?.view ?? null } : {})} /></div>;
}
