// The game's own art for the HUD: ability icons for the sections, item icons for the stats pages.
// All from the Dota CDN the site already uses for heroes.

const CDN = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react';
export const abilityIcon = (name: string): string => `${CDN}/abilities/${name}.png`;
export const itemIcon = (name: string): string => `${CDN}/items/${name}.png`;

/** Each section's ability, chosen for what it does: time for the schedule, a duel for a match. */
export const ABILITY = {
  schedule: 'faceless_void_time_walk',
  tables: 'keeper_of_the_light_illuminate',
  swiss: 'dark_seer_vacuum',
  teams: 'meepo_divided_we_stand',
  register: 'chen_holy_persuasion',
  match: 'legion_commander_duel',
  champion: 'skeleton_king_reincarnation',
  bracket: 'axe_culling_blade',
  lan: 'disruptor_static_storm',
  cards: 'rubick_spell_steal',
  pickem: 'oracle_fates_edict',
  fantasy: 'invoker_invoke',
  prep: 'bounty_hunter_track',
  roster: 'meepo_divided_we_stand',
  matches: 'legion_commander_duel',
  style: 'invoker_invoke',
  dossier: 'bounty_hunter_track',
  watch: 'wisp_relocate',
  best: 'alchemist_goblins_greed',
} as const;

/** The 23 stats pages as the shop's items. */
export const ITEM: Record<string, string> = {
  rankingi: 'aegis', rekordy: 'rapier', liderzy: 'ultimate_scepter', bohaterowie: 'tome_of_knowledge', 'druzyna-tygodnia': 'cheese', osiagniecia: 'moon_shard',
  elo: 'octarine_core', dotadle: 'bottle', 'kto-to': 'dust', 'wyzej-nizej': 'magic_wand', dossier: 'gem', gielda: 'hand_of_midas', tiery: 'black_king_bar',
  blizniacy: 'manta', wyscig: 'travel_boots', odciski: 'ward_observer', kolekcja: 'heart', draft: 'smoke_of_deceit', meta: 'radiance', konstelacja: 'aether_lens',
  historie: 'sheepstick', kronika: 'refresher', laboratorium: 'ward_sentry',
};
