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
  account: { tabs: { profile: 'Profil', matches: 'Mecze', roster: 'Skład', availability: 'Dostępność', register: 'Zapisz drużynę' } },
};
