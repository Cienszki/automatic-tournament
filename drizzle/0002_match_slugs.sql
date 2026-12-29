ALTER TABLE "app"."matches" ADD COLUMN "slug" text;
--> statement-breakpoint
-- Every match that is already there gets its slug, by the rules of `matchSlugs`
-- (src/features/schedule/domain/match-slugs.ts); match-slugs.db.test.ts holds the two together.
CREATE FUNCTION pg_temp.slugify(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT trim(BOTH '-' FROM regexp_replace(lower(regexp_replace(normalize(
    replace(replace(replace(replace(replace(translate(t, 'łŁøØđĐ', 'lLoOdD'), 'ß', 'ss'), 'æ', 'ae'), 'Æ', 'ae'), 'œ', 'oe'), 'Œ', 'oe'),
    NFD), '[\u0300-\u036f]', '', 'g')), '[^a-z0-9]+', '-', 'g'));
$$;
--> statement-breakpoint
DO $$
DECLARE
  m record;
  slug_ text;
  nth int;
BEGIN
  FOR m IN
    WITH
    bracket AS (
      SELECT x.tournament_id, x.stage_id, x.id, x.bracket_side AS side, x.round, x.bracket_position AS place, x.next_winner_match_id AS next,
        bool_or(x.bracket_side = 'lower') OVER stage_ AS is_double,
        max(x.round) FILTER (WHERE x.bracket_side NOT IN ('third_place', 'wildcard')) OVER stage_ AS last_round
      FROM app.matches x JOIN app.stages st ON st.tournament_id = x.tournament_id AND st.id = x.stage_id
      WHERE st.kind = 'bracket' AND x.bracket_side IS NOT NULL
      WINDOW stage_ AS (PARTITION BY x.tournament_id, x.stage_id)
    ),
    finals AS (
      SELECT *, count(*) OVER (PARTITION BY tournament_id, stage_id) AS n FROM bracket
      WHERE side = 'final' OR (side = 'upper' AND round = last_round AND next IS NULL)
    ),
    semis AS (
      SELECT b.*, count(*) OVER (PARTITION BY b.tournament_id, b.stage_id) AS n FROM bracket b
      JOIN finals f ON f.tournament_id = b.tournament_id AND f.stage_id = b.stage_id AND f.id = b.next
      WHERE f.n = 1 AND NOT b.is_double AND b.side IN ('upper', 'final')
    ),
    quarters AS (
      SELECT b.*, count(*) OVER (PARTITION BY b.tournament_id, b.stage_id) AS n FROM bracket b
      JOIN semis f ON f.tournament_id = b.tournament_id AND f.stage_id = b.stage_id AND f.id = b.next
      WHERE f.n = 2 AND b.side IN ('upper', 'final')
    ),
    eighths AS (
      SELECT b.*, count(*) OVER (PARTITION BY b.tournament_id, b.stage_id) AS n FROM bracket b
      JOIN quarters f ON f.tournament_id = b.tournament_id AND f.stage_id = b.stage_id AND f.id = b.next
      WHERE f.n = 4 AND b.side IN ('upper', 'final')
    ),
    rounds AS (
      SELECT b.*, CASE
        WHEN b.side = 'third_place' THEN 'third-place'
        WHEN b.side = 'wildcard' THEN 'wildcard' || CASE WHEN b.round > 1 THEN '-round-' || b.round ELSE '' END
        WHEN (b.tournament_id, b.id) IN (SELECT tournament_id, id FROM finals) THEN 'final'
        WHEN b.is_double AND (b.tournament_id, b.next) IN (SELECT tournament_id, id FROM finals) THEN b.side || '-final'
        WHEN b.side = 'lower' THEN 'lower-round-' || b.round
        WHEN (b.tournament_id, b.id) IN (SELECT tournament_id, id FROM semis WHERE n = 2) THEN 'semifinal'
        WHEN (b.tournament_id, b.id) IN (SELECT tournament_id, id FROM quarters WHERE n = 4) THEN 'quarterfinal'
        WHEN (b.tournament_id, b.id) IN (SELECT tournament_id, id FROM eighths WHERE n = 8) THEN 'round-of-16'
        ELSE CASE WHEN b.is_double THEN 'upper-round-' ELSE 'round-' END || b.round
      END AS key FROM bracket b
    ),
    slots AS (
      SELECT tournament_id, id, key || CASE WHEN count(*) OVER (PARTITION BY tournament_id, stage_id, key) > 1
        THEN '-' || row_number() OVER (PARTITION BY tournament_id, stage_id, key ORDER BY coalesce(place, 0), id COLLATE "C") ELSE '' END AS slug
      FROM rounds
    ),
    names AS (
      SELECT tournament_id, id, coalesce(nullif(pg_temp.slugify(name), ''), pg_temp.slugify(id)) AS slug FROM app.teams
    )
    SELECT x.tournament_id, x.id, CASE
        WHEN sl.slug IS NOT NULL AND EXISTS (SELECT 1 FROM app.matches f WHERE f.tournament_id = x.tournament_id AND x.id IN (f.next_winner_match_id, f.next_loser_match_id)) THEN sl.slug
        WHEN a.slug IS NOT NULL AND b.slug IS NOT NULL THEN a.slug || '-vs-' || b.slug
        WHEN x.status = 'bye' AND coalesce(a.slug, b.slug) IS NOT NULL THEN coalesce(a.slug, b.slug) || '-bye'
        ELSE coalesce(sl.slug, 'round-' || x.round)
      END AS base
    FROM app.matches x
    JOIN app.stages st ON st.tournament_id = x.tournament_id AND st.id = x.stage_id
    LEFT JOIN slots sl ON sl.tournament_id = x.tournament_id AND sl.id = x.id
    LEFT JOIN names a ON a.tournament_id = x.tournament_id AND a.id = x.team_a_id
    LEFT JOIN names b ON b.tournament_id = x.tournament_id AND b.id = x.team_b_id
    ORDER BY x.tournament_id, st.position, x.round, coalesce(x.matchday, 0), (x.replaces_match_id IS NOT NULL), x.id COLLATE "C"
  LOOP
    slug_ := m.base;
    nth := 1;
    WHILE EXISTS (SELECT 1 FROM app.matches t WHERE t.tournament_id = m.tournament_id AND t.slug = slug_) LOOP
      nth := nth + 1;
      slug_ := m.base || '-' || nth;
    END LOOP;
    UPDATE app.matches SET slug = slug_ WHERE tournament_id = m.tournament_id AND id = m.id;
  END LOOP;
END
$$;
--> statement-breakpoint
DROP FUNCTION pg_temp.slugify(text);
--> statement-breakpoint
CREATE UNIQUE INDEX "matches_slug_unique" ON "app"."matches" USING btree ("tournament_id","slug");
