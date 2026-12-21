// The Polish text of the shared screens (next-intl, ICU). A design keeps its own text in its own
// folder; see README.md.

export const pl = {
  common: {
    tbd: 'Do ustalenia', vs: 'vs', live: 'Na żywo', today: 'Dziś', more: 'Więcej', back: 'Wróć', close: 'Zamknij', all: 'Wszystkie', next: 'Dalej', prev: 'Wstecz',
    walkover: 'Walkower', bo: 'Bo{n}', mmr: '{n} MMR', points: 'pkt', none: 'Brak',
    matches: '{n, plural, one {# mecz} few {# mecze} many {# meczów} other {# meczu}}',
    games: '{n, plural, one {# gra} few {# gry} many {# gier} other {# gry}}',
    teams: '{n, plural, one {# drużyna} few {# drużyny} many {# drużyn} other {# drużyny}}',
    players: '{n, plural, one {# gracz} few {# graczy} many {# graczy} other {# gracza}}',
    days: '{n, plural, one {# dzień} few {# dni} many {# dni} other {# dnia}}',
    hours: '{n} godz.', minutes: '{n} min', seconds: '{n} s', now: 'teraz', tomorrow: 'jutro', inTime: 'za {time}',
  },
  places: {
    start: 'Start', divisions: 'Dywizje', groups: 'Grupy', table: 'Tabela', swiss: 'Swiss', lan: 'LAN', bracket: 'Playoffy', schedule: 'Terminarz', teams: 'Drużyny',
    stats: 'Statystyki', statsAdvanced: 'Zaawansowane', prep: 'Przygotowanie do meczu', cards: 'Gra karciana', pickem: 'Pick’em', fantasy: 'Fantasy', rules: 'Regulamin',
    prizes: 'Nagrody', privacy: 'Prywatność', account: 'Konto', signin: 'Zaloguj się', notifications: 'Powiadomienia', caster: 'Kącik castera', admin: 'Panel organizatora',
    editions: 'Edycje', notFound: 'Nie ma takiej strony',
  },
  shortcuts: { title: 'Skróty klawiszowe', up: 'Poziom wyżej', help: 'Skróty' },
  schedule: {
    matchday: 'Kolejka {n}', matchdays: 'Kolejki', round: 'Runda {n}', rounds: 'Rundy', playoffs: 'Playoffy', playoffRound: 'Playoffy, runda {n}', lan: 'Finały LAN',
    played: 'Rozegrane', next: 'Następny mecz', mine: 'Twój następny mecz', prep: 'Przygotuj draft', pendingTitle: 'Pary jeszcze nieznane',
    pending: 'Runda {n} zostanie ustalona po zakończeniu rundy {prev}.', byes: '{n, plural, one {Wolny los} other {Wolne losy}}', empty: 'Terminarz pojawi się po losowaniu.',
    emptyDay: 'Brak meczów', toBeSet: 'termin do ustalenia', earlier: 'Wcześniej', later: 'Później', extra: 'Dodatkowy mecz', rematch: 'Powtórka',
    groupStage: 'Faza grupowa',
  },
  search: {
    hero: '{picks}× wybrany, {wins}% wygranych', placeholder: 'Gracz, drużyna, bohater, runda', empty: 'Nic takiego tu nie ma',
    groups: { sections: 'Strony', players: 'Gracze', teams: 'Drużyny', matches: 'Mecze', heroes: 'Bohaterowie', rounds: 'Rundy i grupy', stats: 'Statystyki', rules: 'Regulamin' },
  },
  stories: {
    registration: 'Zapisy trwają do {date}, {time}',
    signedUp: '{n, plural, one {Zapisała się # drużyna} few {Zapisały się # drużyny} many {Zapisało się # drużyn} other {Zapisało się # drużyny}}',
    newTeam: '{team} dołącza do turnieju', firstMatch: 'Pierwszy mecz: {day} {date} o {time}', champion: '{team} wygrywa turniej', live: 'Na żywo: {a} – {b}, {score}',
    next: '{a} – {b}, {day} {date} o {time}', result: '{winner} {score} {loser}', walkover: '{winner} {score} {loser}, walkower', draw: '{winner} {score} {loser}',
    record: 'Rekord, {label}: {value}, {player}{hero, select, none {} other { ({hero})}}', kills: 'Najwięcej zabójstw: {value}, {player}{hero, select, none {} other { ({hero})}}',
    mvp: '{player}, {value} pkt na grę: najlepsza średnia turnieju', leader: '{team} prowadzi w tabeli, {points} pkt', leaderOf: '{team} prowadzi, {group}, {points} pkt',
    streak: '{team}: {n, plural, one {# wygrana z rzędu} few {# wygrane z rzędu} many {# wygranych z rzędu} other {# wygranej z rzędu}}',
    mover: '{team} awansuje o {n, plural, one {# miejsce} few {# miejsca} many {# miejsc} other {# miejsca}}, teraz {place}.',
  },
  notices: {
    teamIn: 'Drużyna {team} jest zapisana', registration: 'Zapisy kończą się {date} o {time}', newTeam: 'Nowa drużyna: {team}', live: 'Trwa twój mecz: {team}',
    next: 'Następny mecz: {team}, {day} {date} o {time}', result: '{me} {score} {team}', cast: 'Castujesz {a} – {b}, {day} {date} o {time}',
    organizer: '{n, plural, one {# mecz} few {# mecze} many {# meczów} other {# meczu}} do obsadzenia', empty: 'Nie ma nic nowego',
  },
  account: {
    tabs: { profile: 'Profil', matches: 'Mecze', roster: 'Skład', availability: 'Dostępność', register: 'Zapisz drużynę', team: 'Moja drużyna' },
    role: { organizer: 'Organizator', caster: 'Caster', captain: 'Kapitan', player: 'Gracz', viewer: 'Bez drużyny' },
    fields: { nick: 'Nick', discord: 'Discord', steam: 'Steam', position: 'Pozycja', mmr: 'MMR' },
    player: 'Gracz', linked: 'Połączony', notLinked: 'Niepołączony', signOut: 'Wyloguj się', notify: 'Powiadomienia na Discordzie',
    notifyMatch: 'Moje mecze', notifyResult: 'Wyniki mojej drużyny', notifyCards: 'Nowe paczki kart',
  },
  signin: { discord: 'Zaloguj przez Discord', google: 'Zaloguj przez Google' },
  register: {
    closes: 'Zapisy kończą się za', closed: 'Zapisy są zamknięte.', cap: 'limit {n} MMR', team: 'Drużyna', name: 'Nazwa', tag: 'Tag', motto: 'Motto', players: 'Gracze', nick: 'Nick', steam: 'Profil Steam',
    addSub: 'Dodaj rezerwowego', remove: 'Usuń', done: '{team} jest na liście', already: '{team} jest już zapisana.',
  },
  start: {
    register: 'Zapisz drużynę', myTeam: 'Moja drużyna', live: 'Mecz na żywo', next: 'Następny mecz', champion: 'Zwycięzca', trailer: 'Zwiastun', sponsor: 'Sponsor', closes: 'Zapisy do {date}, {time}',
  },
  tables: { team: 'Drużyna', m: 'M', w: 'W', d: 'R', l: 'P', pts: 'Pkt', form: 'Forma', crossbox: 'Kto z kim', beforeDraw: 'Tabele pojawią się po losowaniu.', move: '{n, plural, one {# miejsce} few {# miejsca} many {# miejsc} other {# miejsca}} w tydzień' },
  bracket: { final: 'Wielki finał', third: 'Mecz o 3. miejsce', semi: 'Półfinał', round: 'Runda {n}', upper: 'Górna drabinka, runda {n}', lower: 'Dolna drabinka, runda {n}', wildcard: 'Dzika karta', empty: 'Drabinka pojawi się po losowaniu.' },
  match: {
    game: 'Gra {n}', bye: 'Wolny los', winnerOf: 'Zwycięzca {code}', loserOf: 'Przegrany {code}', watch: 'Oglądaj na Twitchu', gold: '{team}: +{n}k złota', bans: 'Bany', unknown: 'Nieznany gracz',
    teamsUnknown: 'Drużyny nie są jeszcze znane.', h2h: 'Wcześniej', forfeited: 'Mecz oddany walkowerem, bez gier.', noGames: 'Ten mecz nie ma zapisanych gier.', standin: 'Stand-in: {name} ({team})',
  },
  team: {
    place: '{n}. miejsce', series: 'Serie', games: 'Gry', won: 'Wygrane', mmr: 'Suma MMR', captain: 'Kapitan', next: 'Następny mecz', noNext: 'Brak zaplanowanego meczu', last: 'Ostatnia seria',
    roster: 'Skład', noRoster: 'Skład nie został jeszcze podany.', substitute: 'Rezerwowy', coach: 'Trener', matches: 'Mecze', noMatches: 'Brak zaplanowanych meczów.', before: 'Ulubieni bohaterowie',
    style: 'Styl gry', length: 'Czas gry', kills: 'Zabójstwa', picks: 'Najczęściej wybierają', bansAgainst: 'Rywale banują im', bansBy: 'Sami banują', none: 'Nie ma jeszcze drużyn.',
  },
  teamPage: {
    record: 'Bilans serii', fantasy: 'Punkty fantasy', winRadiant: 'Wygrane jako Radiant', winDire: 'Wygrane jako Dire', form: 'Forma: ostatnie gry, od najstarszej', copy: 'Kopiuj nick kapitana', copied: 'Skopiowano',
    next: 'Następny mecz', played: 'Rozegrane', places: 'Zapisane drużyny', placesOf: '{n} / {all}', closes: 'Zapisy do {date}, {time}', register: 'Zapisz drużynę', avgMmr: 'Średni MMR',
    status: { verified: 'Zweryfikowana', pending: 'Czeka na weryfikację', rejected: 'Odrzucona' },
  },
  player: { score: 'Punkty',heroes: 'Bohaterowie w sezonie', recent: 'Puby, ostatnie 6 miesięcy', overall: 'Puby, ogólnie', history: 'Historia gier', noGames: 'Brak rozegranych gier w tym sezonie.' },
  stats: { empty: 'Statystyki pojawią się po pierwszych rozegranych grach.' },
  prep: {
    us: 'Moja drużyna', them: 'Rywal', other: 'Inny mecz', series: 'serie {record}', length: 'średnio {time}',
    wins: '{n, plural, one {# wygrana z rzędu} few {# wygrane z rzędu} many {# wygranych z rzędu} other {# wygranej z rzędu}}', losses: '{n, plural, one {# porażka z rzędu} few {# porażki z rzędu} many {# porażek z rzędu} other {# porażki z rzędu}}',
  },
  cards: {
    collect: 'Zbieraj.', build: 'Układaj.', win: 'Wygrywaj.', pitch: 'Zdobądź najlepszą talię i rzuć wyzwanie znajomym. Mecze zajmują ok. 5 minut.', deck: 'Talia', collection: 'Kolekcja {n} / {all}', ranking: 'Ranking', duels: 'Pojedynki',
    level: 'Poziom komputera', levels: { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny' }, play: 'Graj', empty: 'Karty powstaną z pierwszych rozegranych serii.',
  },
  pickem: {
    join: 'Wytypuj końcowe miejsca drużyn.', until: 'Typy do {date}, {time}', locked: 'Typy zamknięte {date}, {time}', place: 'Miejsce {n}', places: 'Miejsca {from}–{to}', remove: 'Usuń', reset: 'Wyczyść', send: 'Wyślij typy', sent: 'Typy wysłane',
  },
  fantasy: { join: 'Ułóż skład z graczy turnieju.', left: 'zostało {n} z {all}', price: 'Cena', rankings: 'Rankingi' },
  rules: { ask: 'Zapytaj', placeholder: 'Ilu rezerwowych możemy mieć?', noAnswer: 'Regulamin o tym nie mówi.', onDiscord: 'Regulamin jest na Discordzie', none: 'Ten turniej nie ma regulaminu.' },
  caster: { only: 'Kącik castera jest dla casterów turnieju.', stream: 'Mój stream', pick: '{team} najczęściej wybiera: {hero} ({n, plural, one {# gra} few {# gry} many {# gier} other {# gry}}, wygrane {wins})', ban: 'Rywale najczęściej banują przeciwko {team}: {hero} ({n}×)', lane: '{role}: {a} ({sa}) i {b} ({sb}), na papierze lepszy {better}' },
  // WP-85: the stats hub, the earlier editions, Pick'em, Fantasy and the caster's matches.
  hub: {
    perGame: 'pkt na grę', bestTeam: 'Najlepsza drużyna', inDraft: 'w drafcie', thresholds: 'progów zdobytych', elo: 'Elo', open: 'Otwórz',
    play: 'Zagraj', captains: 'Dla kapitanów', prepLine: 'Kogo zbanuje rywal? Kto czym zagra? Przećwicz draft, zanim siądziesz do gry.', prepGo: 'Zajrzyj do sztabu',
    advanced: 'Zaawansowane statystyki', cards: 'Zbierz talię i rzuć wyzwanie znajomym', dotadle: 'Gracz, bohater i drużyna dnia', ktoTo: 'Quiz z liczb tego sezonu',
    higher: 'Która liczba jest większa?', pickem: 'Wytypuj końcowe miejsca drużyn', fantasy: 'Ułóż skład z graczy turnieju',
    picksBans: '{picks} pick · {bans} ban', winRate: '{n}% wygranych', round: '{label} · {result}',
  },
  past: {
    edition: 'Poprzednia edycja', allTime: 'Rekordy wszech czasów', best: 'Najlepsi na każdej pozycji', draft: 'Najczęściej w drafcie',
    editions: '{n, plural, one {z # edycji} few {z # edycji} many {z # edycji} other {z # edycji}}', champion: 'mistrz: {team}',
  },
  pickemGame: {
    pitch: 'Ułóż drużyny w kolejności, w jakiej skończą turniej. Drużyna na trafionym miejscu daje tyle punktów, ile stoi przy miejscu.',
    pool: 'Poza playoffami', poolHint: 'Drużyny, które zostaną tutaj, według ciebie nie wejdą do playoffów.', deadline: 'Typy do {date}, {time}',
    closed: 'Typy zamknięte {date}, {time}', yours: 'Twoje typy', table: 'Ranking typujących', points: '{n, plural, one {# pkt} few {# pkt} many {# pkt} other {# pkt}}',
    open: 'Do zdobycia', hit: 'trafione', miss: 'pudło', pending: 'jeszcze gra', place: 'Miejsce {n}', places: 'Miejsca {from}–{to}', none: 'Nie wysłano typów.',
    entrants: '{n, plural, one {# osoba typuje} few {# osoby typują} many {# osób typuje} other {# osoby typuje}}', join: 'Zaloguj się i wytypuj, kto wygra turniej.', you: 'Ty',
    change: 'Możesz je zmieniać do {date}, {time}.', guestTable: 'Ranking pojawi się po rozpoczęciu turnieju.', final: 'Tak skończył się turniej',
  },
  fantasyGame: {
    pitch: 'Wybierz pięciu graczy, po jednym na każdą pozycję, w limicie ceny. Zdobywają punkty fantasy za swoje gry w rundzie.',
    budget: 'Limit {n} MMR', left: 'zostało {n}', over: 'ponad limit o {n}', lock: 'Skład do {date}, {time}', locked: 'Skład zamknięty {date}, {time}',
    lineup: 'Twój skład', table: 'Ranking', round: 'Runda', season: 'Cały sezon', pick: 'Wybierz', save: 'Zapisz skład', saved: 'Skład zapisany', points: '{n} pkt',
    pending: 'gra w tej rundzie', noGames: 'bez gier', empty: 'Nie ustawiono składu.', join: 'Zaloguj się i ułóż swój skład.', you: 'Ty', mmr: '{n} MMR',
    entrants: '{n, plural, one {# osoba gra} few {# osoby grają} many {# osób gra} other {# osoby gra}}', ended: 'Sezon fantasy zakończony',
    budgetPoints: 'Limit {n} pkt', price: 'Cena',
  },
  casting: {
    mine: 'Twoje mecze', upcoming: 'Nadchodzące mecze', take: 'Castuję', join: 'Co-caster', drop: 'Rezygnuję', lead: 'prowadzisz', co: 'co-caster', handOver: 'Oddaj prowadzenie',
    prepare: 'Przygotuj się', preparing: 'Przygotowanie', leads: 'Prowadzi {name}', with: 'z {names}', noneMine: 'Weź mecz z listy obok. Kapitanowie dostaną powiadomienie, kto go poprowadzi.',
    none: 'Brak zaplanowanych meczów.', lobby: 'Lobby {name}', stream: 'Twoja transmisja', streamAdd: 'Dodaj link', ask: 'Zgłoś się na castera', asked: 'Zgłoszenie wysłane. Dostaniesz powiadomienie, gdy organizatorzy je przyjmą.',
    count: 'Castujesz {n} z {all}', free: 'bez castera',
  },
  admin: { matches: 'Mecze do rozegrania', teams: 'Drużyny', results: 'Wyniki', separate: 'Panel ma własny układ i powstaje osobno.', only: 'Panel jest dla organizatorów turnieju.' },
  editions: { champion: 'wygrał {team}', here: 'Jesteś tutaj' },
};
