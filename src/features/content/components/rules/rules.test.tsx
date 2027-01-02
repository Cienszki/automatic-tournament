import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../../../messages/en.json';
import pl from '../../../../../messages/pl.json';
import { EXAMPLE_QUESTIONS } from '../../domain/examples';
import { buildRulebook } from '../../domain/rulebook';

const auth = vi.hoisted(() => ({ user: null as { getIdToken: () => Promise<string> } | null, loading: false, discordLogin: true, prepareSignIn: vi.fn(), signInWithDiscord: vi.fn(), signInGoogleDirect: vi.fn() }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/features/site/frame', () => ({
  useFrame: () => ({ data: { tournamentId: 't1' }, href: (p: { kind: string; section?: string }) => `/liga/${p.kind}${p.section ? `/${p.section}` : ''}` }),
}));

const BOOK = buildRulebook([
  { id: 's1', title: 'Spóźnienia', position: 4, paragraphs: [
    { id: 'a', parentId: null, position: 1, body: 'Można się spóźnić 15 minut, patrz pkt. 5.1.', commentary: 'Liczy się godzina z terminarza.' },
    { id: 'b', parentId: 'a', position: 1, body: 'Pod spodem <img src=x onerror="alert(1)"> i [zły](javascript:alert(1)) <b>znacznik</b>', commentary: null },
  ] },
  { id: 's2', title: 'Kary', position: 5, paragraphs: [{ id: 'c', parentId: null, position: 1, body: 'Walkower.', commentary: null }] },
]);
const DISCORD = 'https://discord.gg/x';

// The components are transformed once before the first test, which on a busy machine takes longer than a test may.
beforeAll(async () => { await import('./RulesView'); }, 120_000);

/** The style says whether an untouched section stands open; jsdom does not read style sheets with containers. */
function wide(open: boolean) {
  document.querySelector<HTMLElement>('.rl-text')?.style.setProperty('--untouched', open ? 'open' : 'folded');
  fireEvent(window, new Event('resize'));
}

/** Fresh modules, so no conversation or answer of the test before is remembered. */
async function show({ section, discord = DISCORD, book = BOOK }: { section?: string; discord?: string | null; book?: typeof BOOK } = {}) {
  vi.resetModules();
  const { RulesView } = await import('./RulesView');
  const view = () => <NextIntlClientProvider locale="pl" messages={pl}><RulesView book={book} section={book.find((s) => s.slug === section)} discord={discord} /></NextIntlClientProvider>;
  const page = render(view());
  wide(true);
  return { ...page, again: () => page.rerender(view()) };
}

const scrolled = vi.fn();
let assistant: { enabled: boolean; down?: boolean; answer: { status: number; body: unknown } };
const asked: { body: { question: string; history: unknown[]; tournamentId: string }; token: string }[] = [];
beforeEach(() => {
  auth.user = null;
  sessionStorage.clear();
  asked.length = 0;
  scrolled.mockReset();
  window.history.replaceState(null, '', '/liga/rules');
  Element.prototype.scrollIntoView = function scroll(this: Element) { scrolled(this.id); };
  assistant = { enabled: true, answer: { status: 200, body: { answer: 'Piętnaście minut [4.1].', covered: true, remainingToday: 9, citations: [{ ref: '4.1', paragraphId: 'a', sectionId: 's1', sectionTitle: 'x', quote: 'Można' }] } } };
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
    if (!init && assistant.down) throw new TypeError('Failed to fetch');
    if (!init) return { ok: true, json: async () => ({ enabled: assistant.enabled }) };
    asked.push({ body: JSON.parse(String(init.body)), token: (init.headers as Record<string, string>).Authorization });
    return { ok: assistant.answer.status < 400, json: async () => assistant.answer.body };
  }));
});

const section = (slug: string) => document.getElementById(slug)!;
const ask = (question: string) => {
  const field = screen.getByRole('textbox');
  fireEvent.change(field, { target: { value: question } });
  fireEvent.keyDown(field, { key: 'Enter' });
};

describe('the rulebook', () => {
  it('shows the sections with their numbers, in the contents and over their rules', async () => {
    await show();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Regulamin');
    expect(screen.getAllByRole('heading', { level: 2 }).map((x) => x.textContent)).toEqual(['4Spóźnienia', '5Kary', 'Zapytaj o regulamin']);
    expect([...document.querySelectorAll('.rl-contents a')].map((a) => a.getAttribute('href'))).toEqual(['/liga/rules/spoznienia', '/liga/rules/kary']);
    // Nothing says open or folded in the HTML: a computer shows them, a phone folds them (rules.css).
    expect(section('kary').hasAttribute('data-open')).toBe(false);
  });

  it('marks the first section in the contents at the top of the page, however short it is', async () => {
    await show();
    await act(() => new Promise<void>((done) => { requestAnimationFrame(() => requestAnimationFrame(() => done())); }));
    expect([...document.querySelectorAll('.rl-contents a')].map((a) => a.hasAttribute('data-on'))).toEqual([true, false]);
  });

  it('keeps the section the visitor went to marked, however short, until they scroll', async () => {
    await show();
    const settle = () => act(() => new Promise<void>((done) => { requestAnimationFrame(() => requestAnimationFrame(() => done())); }));
    const marked = () => document.querySelector('.rl-contents a[data-on]')?.textContent;
    await settle();
    // Every section is above the reading line here, so what is read is the last one.
    vi.stubGlobal('scrollY', 100);
    fireEvent.click(document.querySelector('.rl-contents a')!);
    fireEvent.scroll(window);
    await settle();
    expect(marked()).toBe('4Spóźnienia');
    fireEvent.wheel(window);
    fireEvent.scroll(window);
    await settle();
    expect(marked()).toBe('5Kary');
    fireEvent.click(document.querySelector('#rule-4\\.1 a.rl-n')!);
    fireEvent.scroll(window);
    await settle();
    expect(marked()).toBe('4Spóźnienia');
    vi.stubGlobal('scrollY', 0);
  });

  it('says which sections are open once the page is there, and after each fold', async () => {
    await show();
    const heads = () => ['spoznienia', 'kary'].map((x) => section(x).querySelector('h2 button')!.getAttribute('aria-expanded'));
    expect(heads()).toEqual(['true', 'true']);
    fireEvent.click(section('kary').querySelector('h2 button')!);
    expect(heads()).toEqual(['true', 'false']);
    expect(section('kary')).toHaveAttribute('data-open', 'false');
    // A phone: the style folds them.
    wide(false);
    expect(heads()).toEqual(['false', 'false']);
    fireEvent.click(section('spoznienia').querySelector('h2 button')!);
    expect(heads()).toEqual(['true', 'false']);
  });

  it("lets nothing of an organizer's text become markup or a script", async () => {
    const { container } = await show();
    expect(container.querySelector('img, script, .rl-body b')).toBeNull();
    expect([...container.querySelectorAll('a')].filter((a) => /^\s*javascript:/i.test(a.getAttribute('href') ?? ''))).toEqual([]);
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
    expect(container.textContent).toContain('zły');
  });

  it('goes to the rule a text names or a number is clicked, and puts it in the address', async () => {
    await show();
    fireEvent.click(document.querySelector('.rl-body a')!);
    await waitFor(() => expect(scrolled).toHaveBeenCalledWith('rule-5.1'));
    expect(document.getElementById('rule-5.1')).toHaveAttribute('data-lit');
    expect(section('kary')).toHaveAttribute('data-open', 'true');
    expect(window.location.search).toBe('?rule=5.1');
  });

  it('opens at the rule or the section of its address', async () => {
    window.history.replaceState(null, '', '/liga/rules?rule=4.1.1');
    const first = await show();
    await waitFor(() => expect(scrolled).toHaveBeenCalledWith('rule-4.1.1'));
    expect(document.getElementById('rule-4.1.1')).toHaveAttribute('data-lit');
    first.unmount();
    window.history.replaceState(null, '', '/liga/rules/kary');
    await show({ section: 'kary' });
    expect(section('kary')).toHaveAttribute('data-open', 'true');
    await waitFor(() => expect(scrolled).toHaveBeenLastCalledWith('kary'));
  });

  it('copies the link of a rule when its number is clicked', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText } }));
    await show();
    fireEvent.click(document.getElementById('rule-5.1')!.querySelector('.rl-n')!);
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('?rule=5.1'));
    expect(await screen.findByText('Skopiowano')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("opens the organizer's commentary from its mark", async () => {
    await show();
    expect(screen.queryByText('Liczy się godzina z terminarza.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Komentarz organizatora' }));
    expect(screen.getByText('Liczy się godzina z terminarza.')).toBeInTheDocument();
  });

  it('says where the rules are when there are none here', async () => {
    const { unmount } = await show({ book: [] });
    expect(screen.getByRole('link')).toHaveAttribute('href', DISCORD);
    unmount();
    await show({ book: [], discord: null });
    expect(screen.getByText('Ten turniej nie ma regulaminu.')).toBeInTheDocument();
  });
});

describe('asking the rules', () => {
  it('answers a signed-in visitor with the rules it stands on, and remembers the conversation', async () => {
    auth.user = { getIdToken: async () => 'token' };
    await show();
    ask('Ile można się spóźnić?');
    expect(await screen.findByText(/Piętnaście minut/)).toHaveTextContent('Piętnaście minut 4.1.');
    expect(asked[0]).toEqual({ token: 'Bearer token', body: { tournamentId: 't1', question: 'Ile można się spóźnić?', history: [] } });
    expect(screen.getByText('Pozostało pytań dziś: 9')).toBeInTheDocument();
    fireEvent.click(document.querySelector('.rl-a li button')!);
    await waitFor(() => expect(scrolled).toHaveBeenCalledWith('rule-4.1'));
    ask('A dwa razy?');
    await waitFor(() => expect(asked).toHaveLength(2));
    expect(asked[1].body.history).toEqual([{ role: 'user', text: 'Ile można się spóźnić?' }, { role: 'assistant', text: 'Piętnaście minut [4.1].' }]);
  });

  it("keeps a guest's question until they have signed in, then asks it", async () => {
    const page = await show();
    ask('Kto gra?');
    expect(screen.getByText('Zaloguj się, a odpowiedź pojawi się tutaj.')).toBeInTheDocument();
    expect(asked).toEqual([]);
    // Discord's sign-in leaves the site and comes back: the question is still here.
    expect(sessionStorage.getItem('rules-question:t1')).toBe('Kto gra?');
    fireEvent.click(screen.getByRole('button', { name: 'Discord' }));
    expect(auth.signInWithDiscord).toHaveBeenCalled();
    auth.user = { getIdToken: async () => 'token' };
    await act(async () => page.again());
    await waitFor(() => expect(asked.map((x) => x.body.question)).toEqual(['Kto gra?']));
    expect(sessionStorage.getItem('rules-question:t1')).toBeNull();
  });

  it('warns when the rules do not settle the question, and sends to the Discord', async () => {
    auth.user = { getIdToken: async () => 'token' };
    assistant.answer.body = { answer: 'Tego nie wiem.', covered: false, citations: [] };
    await show();
    ask('Co z pogodą?');
    expect(await screen.findByText(/Regulamin nie rozstrzyga tego do końca/)).toBeInTheDocument();
    expect(document.querySelector('.rl-warn a')).toHaveAttribute('href', DISCORD);
  });

  it('says politely that it is off, that no answer came, or that the day is used up', async () => {
    auth.user = { getIdToken: async () => 'token' };
    assistant.enabled = false;
    const off = await show();
    ask('Halo?');
    expect(await screen.findByText(/Asystent jest teraz wyłączony/)).toBeInTheDocument();
    expect(asked).toEqual([]);
    off.unmount();

    assistant = { enabled: true, answer: { status: 429, body: { error: 'Wykorzystałeś dzisiejszy limit pytań.', reason: 'user_day' } } };
    const spent = await show();
    ask('Halo?');
    expect(await screen.findByText('Wykorzystałeś dzisiejszy limit pytań.')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeDisabled();
    spent.unmount();

    assistant.answer = { status: 500, body: {} };
    await show();
    ask('Halo?');
    expect(await screen.findByText(/Nie udało się uzyskać odpowiedzi/)).toBeInTheDocument();
  });

  it('asks again whether it is on after a failed check, and is not off for the visit', async () => {
    auth.user = { getIdToken: async () => 'token' };
    assistant.down = true;
    await show();
    ask('Halo?');
    expect(await screen.findByText(/Nie udało się uzyskać odpowiedzi/)).toBeInTheDocument();
    assistant.down = false;
    ask('A teraz?');
    expect(await screen.findByText(/Piętnaście minut/)).toBeInTheDocument();
  });

  it('offers questions this rulebook can answer, in every language', async () => {
    await show();
    expect([...document.querySelectorAll('.rl-examples button')].map((x) => x.textContent)).toEqual(['Ile możemy się spóźnić na mecz?']);
    for (const messages of [pl, en]) expect(Object.keys(messages.rulesPage.ask.examples).sort()).toEqual([...EXAMPLE_QUESTIONS].sort());
  });
});
