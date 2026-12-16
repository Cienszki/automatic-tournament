# Review of v9 Klasyka's Start page (2026-12-16)

Written after the owner asked three questions about prototype v9 "Klasyka" ([CLASSIC.md](CLASSIC.md)): what to improve, add and delete; what a fan and a captain see, want and trip over; and why each element of Start is there. It rests on fresh screenshots of `/prototype/navigation?v=9`:

- PDL S2 as a guest, in all five states (zapisy, sezon, dzień meczowy, playoffy, koniec);
- PDL S2 (team Statek) and Wiosenna Furia (team Gang sylwka) as a captain;
- a 390 px phone.

These are proposals for the owner to accept or reject before S12d; nothing here is decided yet.

**In short:** Start works well for a fan who comes back during the season. It works worst for a first-time visitor, who isn't told how the tournament works, and for a captain whose next match isn't paired yet, who sees nothing about their own team.

## 1. What to improve, add and delete

### Delete or shrink

- **The size of the hero.** On a 1440×900 screen the logo and the gameplay clip take about 600 px and carry no information. The moment card starts near the bottom of the first screen, and on a 1366×768 laptop only its top shows. Keep the hero but cut it to about 45% of the screen height, or place the moment card over the picture.
- **The gameplay clip as it is.** With the in-game health bars and names on it, it looks like a live stream. People will click it and nothing happens. It should either be the real stream or a recording, or a calm picture.
- **The heading "POLSKA LIGA DOTA 2"** under a logo that says the same thing.
- **The recruitment description after sign-ups close.** "Nie masz drużyny? Na Discordzie…" still shows after the final.
- **"Drużyna w formie" early in the season.** "Team Poland, 1 wygrana z rzędu" says nothing when eight teams have one win, and the block is half empty. Show it only from a streak of 3 wins.

### Improve

- **The captain sees their own team inconsistently.**
  - On Wiosenna the Gang sylwka captain sees their match three times: the header pill "Twój mecz", the moment card, and the "Twoja drużyna" line.
  - On PDL S2 the Statek captain sees nothing about their team, because round 2 isn't paired yet. The only hints are a highlighted table row and a red dot on the avatar.
  - The fix: one place for "your team" that shows whenever you have a team, even without a match yet. For example: "Statek 1–1, 6th place, round 2 is drawn after round 1 ends".
- **Two countdowns disagree.** The header says "Zapisy · 4 dni" and the card says "3 dni" for the same deadline.
- **The Swiss table on Start reads oddly.**
  - The places go 1, 1, 3, 3, 3 with "2" points. Swiss reads better as records like 2–0 and 1–1, with a line showing who goes to the playoffs.
  - During the playoffs and after the final, Start still shows the Swiss table. So Statek is "1st" right next to the champion, Uncreative Baboons. In those states it should become the bracket or the final placings.
- **Sign-ups use only half the page.** Two of the four columns are empty, and the crests have no names.
- **The champion card is small and sits in a corner.** The end of the season should be the biggest moment on the page.
- **Winners in "Ostatnie wyniki" are in the brand red.** On a sports page red usually reads as a loss.

### Add

- **A one-line format with a season timeline**, for example "16 drużyn · 5 rund Swiss · top 8 do playoffów · finał 2 stycznia", plus a strip Zapisy → Losowanie → Rundy → Playoffy → Finał with "you are here". Nothing on Start answers "how does this work, and how long is left".
- **A way to watch that is always there**, not only during a live match: the next broadcast time, the Twitch channel, and recordings of recent matches. Today the only constant path to the stream is a small icon at the bottom.
- **The whole day's matches on match days**, not just one.
- **After the final:** the top three, an MVP, the recording of the final, and "next edition / get notified".
- **During sign-ups:** places taken out of the total ("9/16"), the start date, the format, the entry rules (Wiosenna's MMR limit), and how to sign up step by step.

## 2. Through the eyes of a fan and a captain

### A fan (guest, PDL S2 in mid-season)

- **Sees first:** the logo and the clip, then the "Następny mecz" card at the bottom right: Late-Gaming vs KS Bystra, poniedziałek 21:00, "za 4 dni".
- **Wants to click:** the clip, thinking it's a stream (nothing happens), then the match card, the table and a team crest.
- **Wants to find:** whether anything is on now, where to watch, who is winning, how the tournament works, how many rounds are left and when the final is.
- **Has trouble with:**
  - there's no "where to watch" until a match is live;
  - the format isn't explained anywhere;
  - "Runda 1" doesn't say "of 5";
  - the table shows 5 of 16 teams with shared places and no explanation;
  - the record card is a bare number;
  - on the phone, the floating match pill covers the description text.

### A captain (Statek on PDL S2, Gang sylwka on Wiosenna)

- **Sees first:** the same hero.
  - On Wiosenna, the next card is their own match with a "Przygotowanie" button, which works well.
  - On PDL, their team appears nowhere above the fold.
- **Wants to click:** their match, "ustaw skład", "podaj dostępność", the opponent's team page, and Discord.
- **Wants to find:**
  - when they play and against whom;
  - whether the time is confirmed;
  - whether the roster is set and the players are available;
  - the lobby details on match day (who creates it, and the bot);
  - the rules on lateness and rescheduling;
  - how to contact the opposing captain;
  - their place, and what they need to advance.
- **Has trouble with:**
  - The to-dos are two small links in a thin line, with no deadline ("do środy 18:00") and no done or not-done state.
  - "Przygotowanie" is a vague label.
  - Nothing on Start says anything about the lobby or check-in on match day.
  - With no paired match there's nothing at all, apart from a red dot that doesn't say what it's for.

## 3. Every element on Start, and why it's there

### Header (the same on every page)

- **Logo ▾**
  - *For:* everyone, especially people returning across editions.
  - *Purpose:* shows which tournament you're in and opens the sheet to switch edition. Top-left is where everyone looks for "home".
  - *Shows:* the tournament's identity.
  - *Doesn't show:* that it's a menu (only a small chevron), or which edition is the current one.
- **The five words** (Start, Terminarz, Tabela, Drużyny, Statystyki)
  - *For:* everyone.
  - *Purpose:* the map of the site. It's always the same five, so you learn it once, and five fits the phone tab bar.
  - *Shows:* the sections and where you are (the underline).
  - *Doesn't show:* rules, prizes or account. Those live in the logo sheet, the footer and the avatar menu.
- **Live pill**
  - *For:* people in a hurry.
  - *Purpose:* the single most urgent fact, on every page.
  - *Shows:* it changes with the state: "Zapisy · 4 dni", "Następny mecz" with two crests and a time, "Twój mecz", "2 na żywo", or nothing after the final.
  - *Doesn't show:* team names (crests only) or the stage.
  - On Start it repeats the moment card. This is the one page where it's redundant; hide it there or show something else.
- **Search**
  - *For:* returning visitors looking for a specific player or team.
  - *Shows:* nothing until you open it.
- **Zaloguj się / avatar**
  - *For:* players, captains, organisers.
  - *Shows:* the red dot means "something to do or unread".
  - *Doesn't show:* what that something is.

### Hero picture (the logo and art or the clip)

- *For:* first-time visitors and sponsors.
- *Purpose:* identity and mood: "this is a real, produced tournament".
- *Why here rather than empty space:* the brand is the organiser's strongest asset.
- *Shows:* no information at all, and it isn't clickable. That makes it the largest element with the least content.

### Title and description

- *For:* first-time visitors.
- *Purpose:* a one-sentence pitch of what this is.
- *Shows:* the organiser's text.
- *Doesn't show:* format, dates, number of teams or the current stage. It's static, so it goes stale after sign-ups close.

### Moment card (bottom right on desktop, first on the phone)

*For:* everyone. It's the page's answer to "what now?", so it sits where the eye ends up after the pitch.

- **Season**
  - *Shows:* the next match of the tournament, or your team's once it's paired, with stage, weekday, time, date and countdown. It opens the match sheet.
  - *Doesn't show:* other matches that day, best-of-3, who's casting, both teams' places or form, or their head-to-head.
- **Live**
  - *Shows:* the score, the game number and clock, "Oglądaj", and the other live matches.
  - *Doesn't show:* heroes, net worth or casters.
- **Sign-ups**
  - *Shows:* the countdown, the crests of signed-up teams with a count, and "Zapisz drużynę".
  - *Doesn't show:* places left, format, start date or entry rules.
- **Draw:** a countdown to the draw.
- **Playoffs**
  - *Shows:* the path of rounds (Półfinał — Wielki finał) and the next match.
  - *Doesn't show:* the bracket itself.
- **Champion**
  - *Shows:* the crest, the name, the final's score and the opponent.
  - *Doesn't show:* 2nd and 3rd place, the MVP, the recording or the prize.

### "Twoja drużyna" line (players and captains only)

- *Purpose:* your own next step, kept thin so it doesn't push the shared content down for fans.
- *Shows:* your next opponent and the time (or "live"), plus the captain's "ustaw skład" and "podaj dostępność".
- *Doesn't show:* deadlines, whether the tasks are done, your place, or lobby details.
- It disappears entirely when your next match isn't paired yet, and repeats the card when it is.

### Ostatnie wyniki (first and widest column)

- *For:* fans who missed last night, and players checking their rivals.
- *Why first:* "what happened?" is the most common reason to come back. Before any results it becomes "Najbliższe mecze".
- *Shows:* the last four results with time and date, crests, scores and the winner highlighted. Each opens its match sheet.
- *Doesn't show:* round or stage, game-by-game scores, heroes, recordings or the MVP.

### Tabela / Grupa B

- *For:* fans and players: the second question, "who's winning?".
- *Shows:* five rows (the top five, or the five around your team) with place, crest, name and points. Your row is highlighted, and the heading opens the full table or group.
- *Doesn't show:*
  - wins and losses, matches played or game difference;
  - tiebreakers, or who played whom;
  - the line for who advances, the other groups, or form.

### Rekord, który padł

- *For:* stats fans, players who want to brag, casters.
- *Purpose:* something new every day, a small story, and a door into Statystyki. It also fills the fourth column at full width.
- *Shows:* the category, the number, the player, the hero, and the hero's art.
- *Doesn't show:* which match or when, the previous record, or whether it's a season or all-time record. It links to the records page, not the match.
- For a first-time visitor it's the weakest block.

### Drużyna w formie

- *For:* fans: a story beyond the table.
- *Shows:* the team with the longest win streak, its length, bars for recent results, and its next opponent and time.
- *Doesn't show:* why the team matters compared with the table, or how a tie between equal streaks is broken (it takes the first).
- It's meaningless in the first rounds.

### During sign-ups, instead of the four blocks above

- **Zapisane drużyny:** up to 12 crests, newest first. No names, no limit, and nothing about who's looking for players.
- **Nagrody:** up to four categories. It doesn't appear on PDL, which has no prizes.
- **Regulamin:** the first five section titles. Not the content, and not what matters to a newcomer, such as the MMR limit.

### Community row

- *Purpose:* things you do once, not on every visit, so they sit at the bottom.
- **Dołącz do Discorda:** for newcomers without a team, and everyone for announcements. It's in Discord's own colour so it's recognised at once. It doesn't show the member count.
- **Zwiastun:** for newcomers and sponsors.
- **Social icons:** includes Twitch, which is currently the only always-visible path to the stream.
- **Sponsors:** their visibility, which is what they pay for.

### Footer

- *For:* people looking for the formal things or the archive.
- *Shows:* Regulamin, Nagrody, Prywatność and Inne edycje.
- *Doesn't show:* a contact for the organiser, or a FAQ.
