'use client';

// One rule: its number, which is its address (`?rule=2.7.2`) and copies it, its text, and the organizer's
// commentary behind a mark. The text is the organizer's Markdown, drawn as React elements by RuleText:
// no markup of theirs reaches the page.

import { MessageSquareText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useState, type MouseEvent } from 'react';
import { RuleText } from '@/components/rules/RuleText';
import { ruleAnchor, type Rule as RuleData } from '../../domain/rulebook';

/** A click the browser keeps for itself: a new tab, a new window. */
export const newWindow = (e: MouseEvent): boolean => e.metaKey || e.ctrlKey || e.shiftKey;

interface Props {
  rule: RuleData;
  href: string;
  lit: boolean;
  /** Its commentary is open. */
  open: boolean;
  onNumber: (number: string) => void;
  onNote: (id: string) => void;
}

export const Rule = memo(function Rule({ rule, href, lit, open, onNumber, onNote }: Props) {
  const t = useTranslations('rulesPage');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);
  const onLink = (e: MouseEvent<HTMLAnchorElement>) => {
    if (newWindow(e)) return;
    e.preventDefault();
    onNumber(rule.number);
    void navigator.clipboard?.writeText(e.currentTarget.href).then(() => setCopied(true), () => {});
  };
  return (
    <div id={ruleAnchor(rule.number)} className="rl-rule" data-depth={rule.depth} data-lit={lit ? '' : undefined}>
      <a href={href} data-site-own="" className="rl-n" data-tip={t('copyLink')} onClick={onLink}>{rule.number}</a>
      <span role="status" className="rl-copied">{copied && <span>{t('copied')}</span>}</span>
      <div className="min-w-0">
        <div className="rl-body font-rules-content" data-note={rule.commentary ? '' : undefined}>
          <RuleText content={rule.body} linkColor="var(--ink-heading)" />
          {rule.commentary && (
            <button type="button" className="rl-mark" aria-expanded={open} aria-label={t('commentary')} data-tip={t('commentary')} onClick={() => onNote(rule.id)}>
              <MessageSquareText aria-hidden />
            </button>
          )}
        </div>
        {rule.commentary && open && <RuleText content={rule.commentary} linkColor="var(--ink-heading)" className="rl-note-text ct-in font-rules-content" />}
      </div>
    </div>
  );
});
