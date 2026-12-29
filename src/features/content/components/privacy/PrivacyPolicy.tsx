// The platform's privacy policy, required by law: the document's text at a reading size. The text is
// the platform's, the same for every tournament; only the page's look is the organizer's.

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { POLICY_DATA } from './policy-data';
import { POLICY_RIGHTS } from './policy-rights';
import '../content.css';
import './privacy.css';

export interface PolicySection { id: string; title: string; content: ReactNode }

/** Change it with the text: section 10 promises the date at the top. */
const UPDATED = '12 stycznia 2026';
const SECTIONS = [...POLICY_DATA, ...POLICY_RIGHTS];

export function PrivacyPolicy() {
  return (
    <article className="pv" lang="pl">
      <p className="pv-date">Ostatnia aktualizacja: <strong>{UPDATED}</strong></p>
      <p>
        Niniejsza Polityka Prywatności opisuje zasady przetwarzania danych osobowych przez
        platformę <strong>dota2inhouse.pl</strong>, prowadzoną przez{' '}
        <strong>Polish Dota 2 Inhouse (PD2IH)</strong>. Dokument ten jest zgodny z
        Rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 z dnia 27 kwietnia
        2016&nbsp;r. w sprawie ochrony osób fizycznych w związku z przetwarzaniem danych
        osobowych i w sprawie swobodnego przepływu takich danych (<strong>RODO</strong>).
      </p>
      <nav className="pv-contents" aria-label="Spis treści">
        <p>Spis treści</p>
        <ul>{SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`}><ChevronRight aria-hidden />{s.title}</a></li>)}</ul>
      </nav>
      {SECTIONS.map((s) => <section key={s.id} id={s.id}><h2>{s.title}</h2>{s.content}</section>)}
      <p className="pv-end">Polityka Prywatności obowiązuje od dnia {UPDATED}.</p>
    </article>
  );
}

export function PrivacyView({ title }: { title: string }) {
  return (
    <div className="ct">
      <div className="pv-page">
        <h1 data-screen-title tabIndex={-1} className="ct-title font-logik-extended-bold">{title}</h1>
        <PrivacyPolicy />
      </div>
    </div>
  );
}
