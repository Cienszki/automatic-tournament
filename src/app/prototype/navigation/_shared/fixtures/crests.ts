// FIXTURE, generated once from the teams' real logos: each team's one colour and how its logo sits in
// a slanted space. The colour is found the way the live site finds it (teams-section/fit.ts, the logo's
// strongest hue); a logo without one gets a colour of its own from a palette, picked by the team's id and
// apart from its alphabetical neighbours. In the finished product this is worked out when a logo is uploaded.

import type { Team } from '../season/world';

/** `a`: width / height. `bg`: the logo's own even background ('' see-through; absent: a photo, drawn to
 *  the edges). `u`, `y`: how far the drawing reaches between two lines leaning 16 degrees, and from top
 *  to bottom, both in widths of the logo. */
export interface CrestInfo { c: string; a?: number; bg?: string; u?: [number, number]; y?: [number, number] }

const PALETTE = ['hsl(2 60% 54%)', 'hsl(211 80% 56%)', 'hsl(145 55% 42%)', 'hsl(28 82% 58%)', 'hsl(280 60% 60%)', 'hsl(180 65% 40%)', 'hsl(44 74% 55%)', 'hsl(330 75% 62%)'];

const CRESTS: Record<string, CrestInfo> = {
  // pdl-s2
  ukWZSzbPxHRFzeX2vCxj: { c: 'hsl(95 50% 45%)', a: 1, bg: '#ffffff', u: [0.426,0.9], y: [0.035,0.95] }, // Bociarnia
  '6lLwVula9Gd2g9V2iJpF': { c: 'hsl(44 74% 55%)', a: 1, bg: '#ffffff', u: [0.226,0.942], y: [0.03,0.955] }, // Bociarnia Junior
  W8MwNbnGJ47ClySu4T9r: { c: 'hsl(223 55% 50%)', a: 1, bg: '#000000', u: [0.288,0.923], y: [0.17,0.835] }, // KS Bystra
  rHdyBSmoIU4NDNMMShrm: { c: 'hsl(270 62% 50%)', a: 1, bg: '#000000', u: [0.166,1.116], y: [0.025,0.94] }, // LATE-GAMING
  fVRNSc9IjxmxobElp9Db: { c: 'hsl(32 55% 50%)', a: 1.105 }, // Nafeedowalem
  xgdYNPVLXxxlh41wjvAU: { c: 'hsl(22 55% 50%)', a: 1 }, // Randomowe Jasie
  GA1fDvQSjqq238zJbBgB: { c: 'hsl(227 90% 62%)', a: 1, bg: '#ffffff', u: [0.193,1.085], y: [0.1,0.9] }, // Sparta Orzechowo
  H3cMXhvvJQwhyY48iLq9: { c: 'hsl(198 80% 56%)', a: 1.01 }, // Statek
  '2f2hIwdITgZW7UjwmGQY': { c: 'hsl(348 83% 50%)', a: 1.6 }, // Team Poland
  lJgvtuKElJqLo5iukMog: { c: 'hsl(250 60% 64%)', a: 1.449, bg: '#ffffff', u: [0.115,0.943], y: [0.04,0.585] }, // TOP SMOK FANS
  NYmU8xmsy7zWwsnM60SW: { c: 'hsl(11 57% 50%)', a: 1.005 }, // Uncreative Baboons
  osYDYGGcjbOtOmPq9NKj: { c: 'hsl(68 55% 50%)', a: 1, bg: '#101110', u: [0.217,1.112], y: [0.015,0.97] }, // Voodoo Monkey
  // wiosenna
  u6kMrDWsUi2WF6GKhWH5: { c: 'hsl(17 60% 50%)', a: 1 }, // Adaś, ile za tę Robotę?
  Ii52VFXiWLS9NcKCAi58: { c: 'hsl(66 55% 50%)', a: 1, bg: '#fdfdfd', u: [0.152,1.111], y: [0.045,0.94] }, // Agresywny Pilates
  RXEbqcFKE0XaWIcufsnj: { c: 'hsl(145 55% 42%)', a: 1, bg: '#ffffff', u: [0.226,0.942], y: [0.03,0.955] }, // Bociarnia Junior
  x2vbMbrLklQ5Fogl1poE: { c: 'hsl(198 55% 62%)', a: 1.042 }, // Bubliny Team
  nVzav95nziXL8mddtpix: { c: 'hsl(95 50% 45%)', a: 1.111 }, // Chrupek zamknij się
  '0OKTuz7PNdsMzKgvRrOh': { c: 'hsl(16 75% 55%)', a: 1.02, bg: '#131415', u: [0.065,1.206], y: [0.025,0.96] }, // Czosnek
  bvpFdNauTeF17fx69L2c: { c: 'hsl(207 55% 50%)', a: 1, bg: '#010510', u: [0.125,1.153], y: [0.035,0.975] }, // Dwa Razy I Do Bazy
  n5uP41hQfGnnZdaHW72h: { c: 'hsl(228 60% 50%)', a: 0.7 }, // Gang sylwka
  c6KuothJZCHyA09sPTJF: { c: 'hsl(330 75% 62%)', a: 1.064 }, // Gramy Dla Wujka
  '2zOyLiVvkJdIHzYb8klX': { c: 'hsl(145 55% 42%)', a: 1, bg: '#000103', u: [0.149,1.116], y: [0.015,0.925] }, // HoundGaming
  zdMgjFO2iTIcCQXwXEn2: { c: 'hsl(53 94% 55%)', a: 1.25, bg: '#ffe419', u: [0.27,1.036], y: [0.075,0.715] }, // Keo Esports
  JPlDAQPMryxuV5zieUNY: { c: 'hsl(31 65% 50%)', a: 1 }, // La Cucaracha
  omyDOuB6gb9syLuqDORc: { c: 'hsl(69 95% 50%)', a: 1, bg: '#000000', u: [0.115,1.134], y: [0.04,0.93] }, // mid diff
  bQVSbkopKwi333zDlvH5: { c: 'hsl(145 55% 42%)', a: 1, bg: '#080b10', u: [0.179,1.089], y: [0.025,0.98] }, // PSY
  VLI67jzh3hYFx9Eysnbn: { c: 'hsl(231 65% 50%)', a: 1, bg: '#000013', u: [0.219,1.09], y: [0.035,0.985] }, // Puck It!
  H3HMslxOZ1zcTd7oX2Ro: { c: 'hsl(239 55% 55%)', a: 1.212, bg: '#5152c6', u: [0.277,0.86], y: [0.175,0.59] }, // Samci Savci
  U58HjwnnhLO1jIcasGF6: { c: 'hsl(211 62% 60%)', a: 1 }, // SEX
  vuFoaCjeDtrCrawOqWRw: { c: 'hsl(86 59% 50%)', a: 1, bg: '#000000', u: [0.206,1.077], y: [0.03,0.955] }, // Siusiaczki
  ipWCrBDspzP77i2ErR27: { c: 'hsl(227 90% 62%)', a: 1, bg: '#ffffff', u: [0.193,1.085], y: [0.1,0.9] }, // Sparta Orzechowo
  Qd2pcCSNMtf8k2LOvkSI: { c: 'hsl(180 65% 40%)', a: 1.111, bg: '#ffffff', u: [0.168,1.101], y: [0.035,0.835] }, // SWAGowyje
  ascZbE2c3v568Yb2bsFN: { c: 'hsl(30 59% 50%)', a: 0.665 }, // Syzyf
  zO8OY2bf8lYsydnqKTrQ: { c: 'hsl(49 55% 50%)', a: 1, bg: '#000000', u: [0.274,1.084], y: [0.06,0.89] }, // Voodoo Monkey
  // letnia
  oOJjrP0iXQLe7TStAtL2: { c: 'hsl(16 75% 55%)' }, // Bubliny Team
  IadWYbJM0wYNw0vk91QF: { c: 'hsl(211 80% 56%)' }, // Chief Industries
  ASkLQqoDGCOPsextQFsl: { c: 'hsl(145 55% 42%)' }, // CINCO PERROS
  yFVMFQqLclFVJxIb9z4D: { c: 'hsl(44 74% 55%)' }, // Dicaprio
  '9Lt1J3HDGPt1aKGtNpdp': { c: 'hsl(211 80% 56%)' }, // divine 640x480
  '1UJX9IGzBBzj4qaLya14': { c: 'hsl(280 60% 60%)' }, // Doink and Destroy
  B7tN51jhfyakg9MwRq2T: { c: 'hsl(44 74% 55%)' }, // Dota Gooners
  sWEfGOW9ZLezKBJhsFGV: { c: 'hsl(199 78% 60%)' }, // drPingwin
  vp6meujV7sdOd1ttMCDH: { c: 'hsl(330 75% 62%)' }, // Frankfurt Beast Awakened
  H1KNJGXWTOwb8pEsxfRf: { c: 'hsl(95 50% 45%)' }, // Greatest Dota Team
  uTtgHBN81CYiRx0yY4ip: { c: 'hsl(199 78% 60%)' }, // gwiazda
  kutPIkCyWUTRi0mjLnzJ: { c: 'hsl(28 82% 58%)' }, // Ja w sprawie pumy
  BEHMbh87I6hdndbo0PdP: { c: 'hsl(280 60% 60%)' }, // Jest Letko
  sNjbhJNDTBhhijMMxN7Y: { c: 'hsl(95 50% 45%)' }, // Kępski Kryształ
  '94FIjqujNxXl6I66piZp': { c: 'hsl(211 80% 56%)' }, // Klałn Fiesta
  xExmM3YrkmYd2hjP01zQ: { c: 'hsl(44 74% 55%)' }, // Luter Disciples
  '17rPs1frASvF0lK8rxY2': { c: 'hsl(330 75% 62%)' }, // Meld z Zaskoczenia
  c9bDJBixghg2ZubJtArw: { c: 'hsl(280 60% 60%)' }, // Na Pałę Gaming
  aKN9a7mPxOLoz1fPFD0S: { c: 'hsl(211 80% 56%)' }, // Obrona Częstochowy
  '4ZFlfUMnz3H82YekSder': { c: 'hsl(16 75% 55%)' }, // Pora na Przygode
  wbv6nLvNj78S2UKTjzCC: { c: 'hsl(95 50% 45%)' }, // Psychiatryk
  YPpnY5CDx9LzN3ZM0723: { c: 'hsl(199 78% 60%)' }, // Skorupiaki
  NFTIoLzXgsqNIbs32IRE: { c: 'hsl(28 82% 58%)' }, // Sparta Sklejka Orzechowo
  xZ6e8mJfS4s2yOxaea7i: { c: 'hsl(145 55% 42%)' }, // Tango Buraczane
  XrMW89HTX4N6gFzQSrK9: { c: 'hsl(280 60% 60%)' }, // Tomek i Przyjaciele
  FvGGo7gOx8nKn8lgWutZ: { c: 'hsl(211 80% 56%)' }, // winagrdium leviosaaa
  // pdl
  pbxZdhd4Rh3YnrvWyMax: { c: 'hsl(31 55% 50%)', a: 0.995, bg: '#ffffff', u: [0.147,1.1], y: [0.07,0.94] }, // Aniołki Andrzeja
  ghoBqZiO3hup5H5z6llI: { c: 'hsl(330 75% 62%)', a: 1, bg: '#ffffff', u: [0.426,0.9], y: [0.035,0.95] }, // Bociarnia
  SI1wtAIlxoxniyRcdk8Y: { c: 'hsl(280 60% 60%)', a: 1, bg: '#ffffff', u: [0.226,0.942], y: [0.03,0.955] }, // Bociarnia Junior
  gaHlisS4uoMUE6A7EYES: { c: 'hsl(207 55% 50%)', a: 1, bg: '#1d242a', u: [0.126,1.104], y: [0.025,0.955] }, // Bubliny Team
  maI35ttrap71Uf3UcgAc: { c: 'hsl(121 55% 50%)', a: 1, bg: '#288028', u: [0.172,1.158], y: [0.125,0.83] }, // Chief Industries
  f3CRJP9gu4iDJgPP2jtf: { c: 'hsl(14 55% 50%)', a: 1.333 }, // Dicaprio
  KUdIieu6eM7tiVvtVi5i: { c: 'hsl(280 60% 60%)', a: 1.333 }, // Dream Stack
  YgBE0C7RHWlqAE1fQQWE: { c: 'hsl(173 57% 50%)', a: 0.665, bg: '#091213', u: [0.272,1.189], y: [0.098,1.346] }, // Kotwica Gaming
  p36E2MsIpLRRllS80QZe: { c: 'hsl(45 55% 60%)', a: 1, bg: '', u: [0.249,1.059], y: [0.055,0.94] }, // Legendy Legendy
  SzXRBRA870NoIOPU1FyZ: { c: 'hsl(24 59% 50%)', a: 1, bg: '#070807', u: [0.235,1.074], y: [0.05,0.92] }, // Mechaniczne Bestie
  SdmT21Pj1eHnIP0ahbzx: { c: 'hsl(6 75% 50%)', a: 1, bg: '#040303', u: [0.12,1.059], y: [0.035,0.885] }, // OGC
  '2gn1YvR9pV1920gG3EmR': { c: 'hsl(199 78% 60%)', a: 1, bg: '#000000', u: [0.236,0.978], y: [0.065,0.89] }, // Palchykivka Junior
  JZHWS1OQZbvPhadVfrvc: { c: 'hsl(0 85% 50%)', a: 1, bg: '', u: [0.193,1.189], y: [0.035,0.94] }, // PD2IH Junior
  PYZRyW53IPMLczycoS1r: { c: 'hsl(0 86% 50%)', a: 1, bg: '', u: [0.148,1.133], y: [0.02,0.975] }, // PD2IH Team
  rsWbPIl6RIkmstpPMToS: { c: 'hsl(9 61% 50%)', a: 1, bg: '#ffffff', u: [0.086,1.022], y: [0.08,0.92] }, // Pora Na Przygode
  sL4C6mkCMKxfLK1fz6Mr: { c: 'hsl(9 85% 50%)', a: 1, bg: '#000000', u: [0.192,1.093], y: [0.04,0.94] }, // Power Rangers
  C0LeY1k40GZ9ICruOeQa: { c: 'hsl(30 55% 54%)', a: 0.995, bg: '#000009', u: [0.186,1.07], y: [0.07,0.94] }, // Roll z Zaskoczenia
  Cg3kyZpc3LvjqbmONt3c: { c: 'hsl(51 91% 53%)', a: 1 }, // Slavic Underdogs
  '3dkzIWuFD6ZYTFtlVALw': { c: 'hsl(348 83% 50%)', a: 1.6 }, // Team Poland
  K8ufzLluRbXdpWtgR6ST: { c: 'hsl(14 55% 50%)', a: 1, bg: '#fefefe', u: [0.175,1.099], y: [0.05,0.945] }, // TEAM TOTALNA PORAŻKA
  PgcLqDqlPvQAOl2J5kxJ: { c: 'hsl(26 55% 50%)', a: 0.595, bg: '', u: [0.126,1.335], y: [0.008,1.639] }, // The Andrzejs
  hoGZu0sbPXkepCVpRaPV: { c: 'hsl(283 71% 50%)', a: 1, bg: '#fefefe', u: [0.156,1.122], y: [0.075,0.91] }, // Throw Inc
  ExgGdFZtYROtW1k9vHYx: { c: 'hsl(211 80% 56%)', a: 1.786 }, // Ultimate On Creep
  S2mhvWQqAP69DXVd74HV: { c: 'hsl(54 55% 50%)', a: 0.975, bg: '#111111', u: [0.221,1.117], y: [0.015,0.995] }, // Voodoo Monkey
};

const hash = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

export const crestInfo = (team: Pick<Team, 'id'>): CrestInfo => CRESTS[team.id] ?? { c: PALETTE[hash(team.id) % PALETTE.length] };
/** The team's one colour, everywhere: its stripe, its header, `--team`. */
export const teamColor = (team: Pick<Team, 'id'>): string => crestInfo(team).c;

/**
 * The logo at the size it is drawn, from the site's own image resizer: 5 to 40 kB instead of the
 * uploaded file (up to 3.3 MB). Two sizes only, so one download serves every place a crest stands.
 */
export function crestSrc(url: string, big = false): string {
  return url.startsWith('https://firebasestorage.googleapis.com/') ? `/_next/image?url=${encodeURIComponent(url)}&w=${big ? 640 : 256}&q=75` : url;
}
