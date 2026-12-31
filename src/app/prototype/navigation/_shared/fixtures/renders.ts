// FIXTURE: where each hero stands in its full-body render (the transparent PNGs of the live site's
// HeroRender): the figure's box and its face, in percent of the picture, and the picture's shape when it
// is not a square. With it a figure can stand on a line at any size, or a stripe can frame the face.
// Boxes measured from the pictures on 2026-12-30; faces marked by eye.

/** [left, top, right, bottom, face x, face y, width / height] */
export type Render = readonly [number, number, number, number, number, number, number?];
export const RENDERS: Record<string, Render> = {
  abaddon: [16, 4, 95, 98, 58, 20], abyssal_underlord: [7, 9, 91, 100, 50, 24], alchemist: [17, 0, 93, 100, 52, 34],
  ancient_apparition: [9, 8, 94, 96, 50, 22], antimage: [11, 4, 89, 100, 52, 12], arc_warden: [2, 2, 85, 100, 48, 14], axe: [8, 6, 97, 92, 69, 14],
  bane: [20, 10, 86, 99, 52, 14], batrider: [18, 13, 79, 62, 56, 24], beastmaster: [5, 0, 99, 97, 60, 22], bloodseeker: [12, 14, 96, 99, 44, 22],
  bounty_hunter: [11, 22, 93, 98, 48, 30], brewmaster: [6, 13, 99, 95, 52, 24], bristleback: [5, 2, 97, 98, 58, 40],
  broodmother: [5, 18, 97, 82, 48, 50, 2], centaur: [18, 4, 91, 100, 44, 16], chaos_knight: [9, 9, 85, 99, 46, 20], chen: [22, 1, 79, 100, 44, 24],
  clinkz: [15, 21, 96, 97, 34, 30], crystal_maiden: [15, 8, 85, 96, 44, 14], dark_seer: [14, 20, 92, 99, 62, 34],
  dark_willow: [31, 8, 84, 96, 54, 38], dawnbreaker: [13, 2, 81, 99, 54, 30], dazzle: [12, 14, 87, 98, 58, 24],
  death_prophet: [25, 1, 82, 100, 46, 22], disruptor: [15, 7, 91, 100, 62, 18], doom_bringer: [25, 5, 92, 96, 44, 28],
  dragon_knight: [11, 1, 85, 99, 54, 10], drow_ranger: [13, 5, 95, 97, 52, 16], earth_spirit: [4, 3, 95, 100, 54, 20],
  earthshaker: [7, 7, 89, 97, 52, 42], elder_titan: [3, 3, 97, 99, 50, 26], ember_spirit: [7, 6, 100, 96, 72, 18],
  enchantress: [31, 5, 77, 98, 44, 20], enigma: [12, 8, 94, 94, 52, 16], faceless_void: [6, 8, 81, 98, 52, 16], furion: [16, 1, 86, 100, 50, 28],
  grimstroke: [8, 6, 93, 93, 42, 20], gyrocopter: [7, 11, 91, 95, 55, 35], hoodwink: [5, 7, 91, 98, 40, 26], huskar: [2, 6, 89, 98, 54, 16],
  invoker: [13, 4, 86, 97, 56, 25], jakiro: [8, 12, 96, 88, 42, 38, 2], juggernaut: [11, 7, 86, 98, 62, 16],
  keeper_of_the_light: [7, 4, 91, 97, 66, 12], kez: [24, 2, 76, 99, 52, 38], kunkka: [10, 1, 96, 99, 68, 12], largo: [14, 15, 92, 92, 50, 30],
  legion_commander: [14, 2, 90, 99, 50, 18], leshrac: [25, 5, 78, 100, 46, 18], lich: [11, 6, 89, 96, 54, 18], life_stealer: [1, 18, 92, 85, 26, 34],
  lina: [15, 6, 85, 93, 52, 14], lion: [8, 4, 95, 98, 56, 16], lone_druid: [1, 4, 99, 94, 35, 30], luna: [15, 3, 88, 98, 54, 14],
  lycan: [6, 17, 92, 92, 50, 24], magnataur: [2, 5, 99, 94, 58, 20], marci: [36, 3, 65, 99, 50, 10], mars: [9, 6, 96, 100, 55, 16],
  medusa: [20, 2, 95, 97, 48, 22], meepo: [8, 40, 97, 82, 50, 46], mirana: [11, 8, 94, 95, 64, 14], monkey_king: [8, 9, 96, 93, 50, 16],
  morphling: [21, 10, 93, 83, 50, 25], muerta: [28, 4, 80, 99, 48, 18], naga_siren: [13, 18, 97, 87, 58, 30], necrolyte: [21, 5, 89, 98, 54, 30],
  nevermore: [6, 7, 92, 96, 52, 30], night_stalker: [4, 2, 94, 97, 54, 22], nyx_assassin: [12, 15, 92, 87, 55, 38],
  obsidian_destroyer: [7, 5, 89, 100, 50, 24], ogre_magi: [6, 3, 96, 97, 48, 18], omniknight: [17, 4, 82, 98, 50, 12],
  oracle: [9, 4, 93, 100, 52, 20], pangolier: [11, 7, 95, 97, 75, 14], phantom_assassin: [8, 2, 89, 99, 61, 14],
  phantom_lancer: [7, 4, 83, 99, 65, 16], phoenix: [9, 14, 96, 93, 48, 42], primal_beast: [0, 3, 100, 100, 36, 38, 1.575],
  puck: [22, 24, 82, 95, 51, 45], pudge: [6, 28, 93, 90, 54, 39], pugna: [5, 11, 83, 99, 34, 24], queenofpain: [3, 11, 97, 94, 47, 18],
  rattletrap: [18, 9, 95, 99, 50, 24], razor: [29, 6, 75, 94, 55, 14], riki: [7, 15, 85, 95, 46, 28], ringmaster: [16, 4, 82, 91, 53, 13, 1.026],
  rubick: [12, 4, 85, 100, 44, 33], sand_king: [19, 4, 88, 98, 44, 50], shadow_demon: [15, 5, 93, 99, 47, 18],
  shadow_shaman: [12, 16, 84, 99, 36, 27], shredder: [5, 4, 96, 97, 48, 36], silencer: [20, 4, 85, 99, 51, 17],
  skeleton_king: [11, 5, 88, 98, 55, 20], skywrath_mage: [16, 24, 83, 94, 46, 32], slardar: [1, 6, 97, 90, 45, 20], slark: [4, 12, 97, 91, 50, 36],
  snapfire: [14, 14, 98, 89, 50, 38], sniper: [4, 6, 84, 97, 50, 17], spectre: [12, 3, 95, 96, 54, 27], spirit_breaker: [8, 11, 99, 99, 64, 50],
  storm_spirit: [23, 9, 81, 98, 50, 20], sven: [5, 7, 96, 99, 69, 27], techies: [6, 5, 96, 94, 45, 36], templar_assassin: [3, 23, 96, 92, 46, 28],
  terrorblade: [9, 2, 85, 100, 51, 34], tidehunter: [8, 12, 99, 95, 70, 28], tinker: [1, 11, 100, 87, 50, 36], tiny: [1, 12, 93, 91, 45, 34],
  treant: [10, 7, 89, 99, 50, 30], troll_warlord: [12, 8, 84, 98, 58, 24], tusk: [6, 13, 94, 94, 51, 28], undying: [22, 6, 82, 98, 48, 18],
  ursa: [15, 16, 97, 92, 51, 34], vengefulspirit: [9, 4, 94, 100, 61, 23], venomancer: [17, 13, 86, 98, 50, 44], viper: [13, 24, 86, 80, 46, 35],
  visage: [18, 27, 77, 80, 46, 50], void_spirit: [26, 2, 81, 98, 53, 19], warlock: [6, 4, 94, 98, 52, 25], weaver: [2, 22, 100, 79, 38, 44],
  windrunner: [12, 4, 87, 100, 49, 15], winter_wyvern: [7, 15, 93, 82, 52, 31], wisp: [27, 24, 75, 75, 50, 50], witch_doctor: [19, 2, 79, 99, 53, 41],
  zuus: [25, 3, 79, 99, 51, 12],
};
