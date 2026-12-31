// Where each hero stands in Valve's full-body picture of it: the figure's box and its face, in percent
// of the picture, and the picture's shape where it is not a square. With it a figure can stand on a line
// at any size, or a stripe can frame the face. The boxes were measured from the pictures on 2026-12-30;
// the faces were marked by eye. A hero that is not here has no figure (renders.test.ts names it).

/** [Valve's name, left, top, right, bottom, face x, face y, width / height] */
type Render = readonly [name: string, number, number, number, number, number, number, number?];

const RENDERS: Readonly<Record<number, Render>> = {
  1: ['antimage', 11, 4, 89, 100, 52, 12], 2: ['axe', 8, 6, 97, 92, 69, 14], 3: ['bane', 20, 10, 86, 99, 52, 14],
  4: ['bloodseeker', 12, 14, 96, 99, 44, 22], 5: ['crystal_maiden', 15, 8, 85, 96, 44, 14], 6: ['drow_ranger', 13, 5, 95, 97, 52, 16],
  7: ['earthshaker', 7, 7, 89, 97, 52, 42], 8: ['juggernaut', 11, 7, 86, 98, 62, 16], 9: ['mirana', 11, 8, 94, 95, 64, 14],
  10: ['morphling', 21, 10, 93, 83, 50, 25], 11: ['nevermore', 6, 7, 92, 96, 52, 30], 12: ['phantom_lancer', 7, 4, 83, 99, 65, 16],
  13: ['puck', 22, 24, 82, 95, 51, 45], 14: ['pudge', 6, 28, 93, 90, 54, 39], 15: ['razor', 29, 6, 75, 94, 55, 14],
  16: ['sand_king', 19, 4, 88, 98, 44, 50], 17: ['storm_spirit', 23, 9, 81, 98, 50, 20], 18: ['sven', 5, 7, 96, 99, 69, 27],
  19: ['tiny', 1, 12, 93, 91, 45, 34], 20: ['vengefulspirit', 9, 4, 94, 100, 61, 23], 21: ['windrunner', 12, 4, 87, 100, 49, 15],
  22: ['zuus', 25, 3, 79, 99, 51, 12], 23: ['kunkka', 10, 1, 96, 99, 68, 12], 25: ['lina', 15, 6, 85, 93, 52, 14], 26: ['lion', 8, 4, 95, 98, 56, 16],
  27: ['shadow_shaman', 12, 16, 84, 99, 36, 27], 28: ['slardar', 1, 6, 97, 90, 45, 20], 29: ['tidehunter', 8, 12, 99, 95, 70, 28],
  30: ['witch_doctor', 19, 2, 79, 99, 53, 41], 31: ['lich', 11, 6, 89, 96, 54, 18], 32: ['riki', 7, 15, 85, 95, 46, 28],
  33: ['enigma', 12, 8, 94, 94, 52, 16], 34: ['tinker', 1, 11, 100, 87, 50, 36], 35: ['sniper', 4, 6, 84, 97, 50, 17],
  36: ['necrolyte', 21, 5, 89, 98, 54, 30], 37: ['warlock', 6, 4, 94, 98, 52, 25], 38: ['beastmaster', 5, 0, 99, 97, 60, 22],
  39: ['queenofpain', 3, 11, 97, 94, 47, 18], 40: ['venomancer', 17, 13, 86, 98, 50, 44], 41: ['faceless_void', 6, 8, 81, 98, 52, 16],
  42: ['skeleton_king', 11, 5, 88, 98, 55, 20], 43: ['death_prophet', 25, 1, 82, 100, 46, 22], 44: ['phantom_assassin', 8, 2, 89, 99, 61, 14],
  45: ['pugna', 5, 11, 83, 99, 34, 24], 46: ['templar_assassin', 3, 23, 96, 92, 46, 28], 47: ['viper', 13, 24, 86, 80, 46, 35],
  48: ['luna', 15, 3, 88, 98, 54, 14], 49: ['dragon_knight', 11, 1, 85, 99, 54, 10], 50: ['dazzle', 12, 14, 87, 98, 58, 24],
  51: ['rattletrap', 18, 9, 95, 99, 50, 24], 52: ['leshrac', 25, 5, 78, 100, 46, 18], 53: ['furion', 16, 1, 86, 100, 50, 28],
  54: ['life_stealer', 1, 18, 92, 85, 26, 34], 55: ['dark_seer', 14, 20, 92, 99, 62, 34], 56: ['clinkz', 15, 21, 96, 97, 34, 30],
  57: ['omniknight', 17, 4, 82, 98, 50, 12], 58: ['enchantress', 31, 5, 77, 98, 44, 20], 59: ['huskar', 2, 6, 89, 98, 54, 16],
  60: ['night_stalker', 4, 2, 94, 97, 54, 22], 61: ['broodmother', 5, 18, 97, 82, 48, 50, 2], 62: ['bounty_hunter', 11, 22, 93, 98, 48, 30],
  63: ['weaver', 2, 22, 100, 79, 38, 44], 64: ['jakiro', 8, 12, 96, 88, 42, 38, 2], 65: ['batrider', 18, 13, 79, 62, 56, 24],
  66: ['chen', 22, 1, 79, 100, 44, 24], 67: ['spectre', 12, 3, 95, 96, 54, 27], 68: ['ancient_apparition', 9, 8, 94, 96, 50, 22],
  69: ['doom_bringer', 25, 5, 92, 96, 44, 28], 70: ['ursa', 15, 16, 97, 92, 51, 34], 71: ['spirit_breaker', 8, 11, 99, 99, 64, 50],
  72: ['gyrocopter', 7, 11, 91, 95, 55, 35], 73: ['alchemist', 17, 0, 93, 100, 52, 34], 74: ['invoker', 13, 4, 86, 97, 56, 25],
  75: ['silencer', 20, 4, 85, 99, 51, 17], 76: ['obsidian_destroyer', 7, 5, 89, 100, 50, 24], 77: ['lycan', 6, 17, 92, 92, 50, 24],
  78: ['brewmaster', 6, 13, 99, 95, 52, 24], 79: ['shadow_demon', 15, 5, 93, 99, 47, 18], 80: ['lone_druid', 1, 4, 99, 94, 35, 30],
  81: ['chaos_knight', 9, 9, 85, 99, 46, 20], 82: ['meepo', 8, 40, 97, 82, 50, 46], 83: ['treant', 10, 7, 89, 99, 50, 30],
  84: ['ogre_magi', 6, 3, 96, 97, 48, 18], 85: ['undying', 22, 6, 82, 98, 48, 18], 86: ['rubick', 12, 4, 85, 100, 44, 33],
  87: ['disruptor', 15, 7, 91, 100, 62, 18], 88: ['nyx_assassin', 12, 15, 92, 87, 55, 38], 89: ['naga_siren', 13, 18, 97, 87, 58, 30],
  90: ['keeper_of_the_light', 7, 4, 91, 97, 66, 12], 91: ['wisp', 27, 24, 75, 75, 50, 50], 92: ['visage', 18, 27, 77, 80, 46, 50],
  93: ['slark', 4, 12, 97, 91, 50, 36], 94: ['medusa', 20, 2, 95, 97, 48, 22], 95: ['troll_warlord', 12, 8, 84, 98, 58, 24],
  96: ['centaur', 18, 4, 91, 100, 44, 16], 97: ['magnataur', 2, 5, 99, 94, 58, 20], 98: ['shredder', 5, 4, 96, 97, 48, 36],
  99: ['bristleback', 5, 2, 97, 98, 58, 40], 100: ['tusk', 6, 13, 94, 94, 51, 28], 101: ['skywrath_mage', 16, 24, 83, 94, 46, 32],
  102: ['abaddon', 16, 4, 95, 98, 58, 20], 103: ['elder_titan', 3, 3, 97, 99, 50, 26], 104: ['legion_commander', 14, 2, 90, 99, 50, 18],
  105: ['techies', 6, 5, 96, 94, 45, 36], 106: ['ember_spirit', 7, 6, 100, 96, 72, 18], 107: ['earth_spirit', 4, 3, 95, 100, 54, 20],
  108: ['abyssal_underlord', 7, 9, 91, 100, 50, 24], 109: ['terrorblade', 9, 2, 85, 100, 51, 34], 110: ['phoenix', 9, 14, 96, 93, 48, 42],
  111: ['oracle', 9, 4, 93, 100, 52, 20], 112: ['winter_wyvern', 7, 15, 93, 82, 52, 31], 113: ['arc_warden', 2, 2, 85, 100, 48, 14],
  114: ['monkey_king', 8, 9, 96, 93, 50, 16], 119: ['dark_willow', 31, 8, 84, 96, 54, 38], 120: ['pangolier', 11, 7, 95, 97, 75, 14],
  121: ['grimstroke', 8, 6, 93, 93, 42, 20], 123: ['hoodwink', 5, 7, 91, 98, 40, 26], 126: ['void_spirit', 26, 2, 81, 98, 53, 19],
  128: ['snapfire', 14, 14, 98, 89, 50, 38], 129: ['mars', 9, 6, 96, 100, 55, 16], 131: ['ringmaster', 16, 4, 82, 91, 53, 13, 1.026],
  135: ['dawnbreaker', 13, 2, 81, 99, 54, 30], 136: ['marci', 36, 3, 65, 99, 50, 10], 137: ['primal_beast', 0, 3, 100, 100, 36, 38, 1.575],
  138: ['muerta', 28, 4, 80, 99, 48, 18], 145: ['kez', 24, 2, 76, 99, 52, 38], 155: ['largo', 14, 15, 92, 92, 50, 30],
};

export interface HeroRender {
  name: string;
  /** The figure's box in the picture, and its face, from 0 to 1. */
  left: number; top: number; right: number; bottom: number; faceX: number; faceY: number;
  /** The picture's width by its height. */
  ratio: number;
}

export function heroRenderOf(heroId: number): HeroRender | null {
  const r = RENDERS[heroId];
  if (!r) return null;
  const [name, left, top, right, bottom, faceX, faceY, ratio = 1] = r;
  return { name, left: left / 100, top: top / 100, right: right / 100, bottom: bottom / 100, faceX: faceX / 100, faceY: faceY / 100, ratio };
}
