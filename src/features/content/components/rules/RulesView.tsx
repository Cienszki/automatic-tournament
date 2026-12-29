// Regulamin: its heading, and the rulebook or, where there is none, where the rules are. Server
// component; the page gives the rulebook's client part its own words.

import { useTranslations } from 'next-intl';
import { exampleQuestions } from '../../domain/examples';
import type { RulebookSection } from '../../domain/rulebook';
import { Rulebook } from './Rulebook';
import '../content.css';
import './rules.css';

interface Props {
  book: RulebookSection[];
  section?: RulebookSection;
  /** The organizer's Discord. */
  discord: string | null;
}

export function RulesView({ book, section, discord }: Props) {
  const t = useTranslations('rulesPage');
  return (
    <div className="ct">
      <div className="rl-page">
        <h1 data-screen-title tabIndex={-1} className="ct-title font-logik-extended-bold">{t('title')}</h1>
        {book.length > 0 ? <Rulebook book={book} sectionId={section?.id} examples={exampleQuestions(book)} discord={discord} /> : (
          <p className="ct-none">{discord ? <a href={discord} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t('onDiscord')}</a> : t('none')}</p>
        )}
      </div>
    </div>
  );
}
