# Nagrody: five ideas (WP-90, 2026-12-29)

The owner turned down the first Nagrody (a podium of wreaths) and asked for a remake from the ground up, with the way organizers fill it. Prototype: `/prototype/navigation/prizes?v=10&t=wiosenna&s=finished&x-prizes=1` to `5`; on Wiosenna `&x-pool=2` shows an invented full pool (money, places 3–4, special prizes). The admin side is only an idea here.

| | 1. Podium | 2. Gablota | 3. Pasy | 4. Plakat | 5. Wyścig |
|---|---|---|---|---|---|
| **Visitor** | Steps by height, the prizes' pictures stand on them, special prizes in a line below | One prize at a time, large; all the others as thumbnails below, by place | A full-height slanted stripe for each place, as in Drużyny; pointing at one opens it | The organizer's own graphic fills the page; points on it open a short note | A line for each prize: what it is, for what, and who is in the running now |
| **After the final** | The team's crest and name on its step | The team beside each prize | The team in its stripe | The team's label on the graphic | The winner in each line |
| **Organizer** | Clicks a step, adds prizes: name, count, picture | Keeps a list of prizes, each with picture, description and who gets it | Fills a table: a row for each place, drags to reorder | Uploads a graphic, clicks to place points and winner labels | Adds a prize and picks a rule from a list (place, statistic, draw); the platform finds the winner |
| **Good** | Understood at once; all on one screen | Best for sponsors and good photos | Fits the site; any number of places; works without pictures | Total freedom, unlike any other tournament | Alive during the whole tournament; winners appear by themselves |
| **Bad** | Three steps at most; needs pictures with no background | Not everything at once; blurry photos show | Contents of closed stripes are hidden | Needs a graphic, and a new one for each change; weak on a phone, for search and for screen readers | Less impressive to look at; with place prizes only, half of it says "po finale" |

## The decision (owner, 2026-12-29)

**Version 5, Wyścig**, with the full list of rules below. The other four stay in the prototype for reference.

**A prize** has: who gets it (one rule), a name, a count (one for each player, or one for the team), an amount of money instead of a name where it is money, a picture, a short note, a position, and visible or hidden. Several prizes with the same rule stand in one line (Wiosenna's first place has four).

**The rules:**

| Rule | Settings | The line shows |
|---|---|---|
| Final place | from, to (`1`, or `3` to `4`) | teams still in the running; at the end the winner |
| Statistic | which one (kills, assists, fantasy points and the others the stats feature computes), best single game or best average, optionally one role | the best three now; at the end the winner |
| MVP of the final | none | the player with the most fantasy points in the final |
| By hand | a sentence saying how (draw, vote, a caster's pick) | "po finale" until the organizer names a player, a team or a written name |

An average counts only players with at least 4 games, as in the prototype. Names and notes are the organizer's own text; the sentence of a rule is made from its settings, so it can be translated.

**Until the admin panel exists** (Treść, stage 3), prizes are filled by the import. Wiosenna gets the seven prizes of the organizer's graphic, with the pictures cut out of it (the prototype's `REAL`). This changes the overhaul's own database only, never the live site.
