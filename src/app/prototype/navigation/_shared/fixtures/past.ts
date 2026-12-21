// FIXTURE: what earlier editions left behind, for Statystyki before the first game of an edition
// (WP-85): the best player at each position, the five best by average score, the single-game
// records and the most contested heroes. Derived on 2026-12-21 from the local database (the stats
// hub's dataset of each finished tournament, through deriveModel, rankPlayers and topPerfs), so
// the prototype needs no second bundle. Public data only: nicknames, Steam avatars, team names.

import type { MetricKey } from '@/features/stats/domain/metrics';

export interface PastLeader { name: string; avatar: string | null; team: string | null; role: string | null; value: number; games: number }
export interface PastRecord { key: MetricKey; value: number; text: string; name: string; avatar: string | null; team: string | null; heroId: number; at: number }
export interface PastHero { heroId: number; picks: number; wins: number; bans: number }
export interface PastStats { games: number; roles: PastLeader[]; top: PastLeader[]; records: PastRecord[]; heroes: PastHero[] }

/** By the edition's slug. */
export const PAST: Record<string, PastStats> = {
  letnia: {
    games: 141,
    roles: [
      {name:'Fey',avatar:'https://avatars.steamstatic.com/59439e2267fe5b30897bc5444400c61fed5efb6d_medium.jpg',team:'divine 640x480',role:'Carry',value:15.86,games:16},
      {name:'Gandalf1k',avatar:'https://avatars.steamstatic.com/7b88d8297813f4e7da450c986b1e3486a989b5da_medium.jpg',team:'Psychiatryk',role:'Mid',value:17.13,games:24},
      {name:'Andrzej',avatar:'https://avatars.steamstatic.com/1793b8c82000f50d2f44b56154a2c0cd8c509d8d_medium.jpg',team:'Na Pałę Gaming',role:'Offlane',value:13.61,games:14},
      {name:'Wauek',avatar:'https://avatars.steamstatic.com/8442685651231b08503c282a75c5f324df2ae085_medium.jpg',team:'Ja w sprawie pumy',role:'Soft Support',value:11.03,games:17},
      {name:'Bacześ',avatar:'https://avatars.steamstatic.com/1b815785ea847659b1942a6ab573984ce953a038_medium.jpg',team:'Psychiatryk',role:'Hard Support',value:10.28,games:24},
    ],
    top: [
      {name:'Gandalf1k',avatar:'https://avatars.steamstatic.com/7b88d8297813f4e7da450c986b1e3486a989b5da_medium.jpg',team:'Psychiatryk',role:'Mid',value:17.13,games:24},
      {name:'Fey',avatar:'https://avatars.steamstatic.com/59439e2267fe5b30897bc5444400c61fed5efb6d_medium.jpg',team:'divine 640x480',role:'Carry',value:15.86,games:16},
      {name:'Marchewa',avatar:'https://avatars.steamstatic.com/61e5225a298a2d201b7e913e3c602bc98cb268fb_medium.jpg',team:'Ja w sprawie pumy',role:'Mid',value:15.72,games:17},
      {name:'zys (gwiazda)',avatar:'https://avatars.steamstatic.com/9eb187dbbad5aa4133ec9989de1b91b0dc12aba8_medium.jpg',team:'gwiazda',role:'Mid',value:15.63,games:8},
      {name:'SiriusTasher',avatar:'https://avatars.steamstatic.com/b0d2dd817730ea77082b64a6aae313e542274e6a_medium.jpg',team:'winagrdium leviosaaa',role:'Mid',value:15.46,games:8},
    ],
    records: [
      {key:'kills',value:36,text:'36',name:'Exotic_Deer',avatar:null,team:'divine 640x480',heroId:14,at:1756839664000},
      {key:'assists',value:51,text:'51',name:'Narrator',avatar:'https://avatars.steamstatic.com/8d0c19c637ac0c77c2bb4a623ce4677edf362156_medium.jpg',team:'Psychiatryk',heroId:101,at:1758230665000},
      {key:'gpm',value:1117,text:'1117',name:'narcotics',avatar:'https://avatars.steamstatic.com/15e690d8c5597e361b6ab24fa48863d28992fe1c_medium.jpg',team:'Tomek i Przyjaciele',heroId:94,at:1758141790000},
      {key:'heroDamage',value:139494,text:'139.5k',name:'narcotics',avatar:'https://avatars.steamstatic.com/15e690d8c5597e361b6ab24fa48863d28992fe1c_medium.jpg',team:'Tomek i Przyjaciele',heroId:94,at:1758141790000},
      {key:'netWorth',value:69843,text:'69.8k',name:'narcotics',avatar:'https://avatars.steamstatic.com/15e690d8c5597e361b6ab24fa48863d28992fe1c_medium.jpg',team:'Tomek i Przyjaciele',heroId:94,at:1758141790000},
      {key:'lastHits',value:1904,text:'1904',name:'narcotics',avatar:'https://avatars.steamstatic.com/15e690d8c5597e361b6ab24fa48863d28992fe1c_medium.jpg',team:'Tomek i Przyjaciele',heroId:94,at:1758141790000},
      {key:'xpm',value:1581,text:'1581',name:'Fey',avatar:'https://avatars.steamstatic.com/59439e2267fe5b30897bc5444400c61fed5efb6d_medium.jpg',team:'divine 640x480',heroId:15,at:1756839664000},
      {key:'towerDamage',value:31714,text:'31.7k',name:'Fey',avatar:'https://avatars.steamstatic.com/59439e2267fe5b30897bc5444400c61fed5efb6d_medium.jpg',team:'divine 640x480',heroId:72,at:1758141790000},
      {key:'heroHealing',value:29412,text:'29.4k',name:'Abedzik',avatar:'https://avatars.steamstatic.com/499eec647fd0e1014d00c699a147bbd511c6d2cb_medium.jpg',team:'CINCO PERROS',heroId:102,at:1757178300000},
      {key:'wards',value:60,text:'60',name:'BlinGG',avatar:'https://avatars.steamstatic.com/d751b0072f97767d4d5996e9f42a9f716195e243_medium.jpg',team:'Meld z Zaskoczenia',heroId:85,at:1755973142000},
      {key:'stacks',value:9,text:'9',name:'Pinacik',avatar:'https://avatars.steamstatic.com/995fcd2a8682d8c6da00d5b478674507b7200f0f_medium.jpg',team:'Bubliny Team',heroId:55,at:1756234628000},
    ],
    heroes: [
      {heroId:135,picks:39,wins:22,bans:89},
      {heroId:39,picks:30,wins:21,bans:90},
      {heroId:53,picks:26,wins:13,bans:81},
      {heroId:70,picks:27,wins:13,bans:79},
      {heroId:2,picks:30,wins:13,bans:67},
    ],
  },
  pdl: {
    games: 120,
    roles: [
      {name:'park',avatar:'https://avatars.steamstatic.com/1b0e996d057716daeb4ec3dd2c0984a76b1e7d37_medium.jpg',team:'Bubliny Team',role:'Carry',value:13.7,games:12},
      {name:'godspell',avatar:'https://avatars.steamstatic.com/b0d2dd817730ea77082b64a6aae313e542274e6a_medium.jpg',team:'Mechaniczne Bestie',role:'Mid',value:14.91,games:14},
      {name:'Mangekyou',avatar:'https://avatars.steamstatic.com/4e4f276aa33039e48ec2e5cd5c92b05ac160fffb_medium.jpg',team:'Slavic Underdogs',role:'Offlane',value:16.98,games:8},
      {name:'BUblinek',avatar:'https://avatars.steamstatic.com/7a348e80ad00a923f1e213d5005e1fd4a32b7f60_medium.jpg',team:'Bubliny Team',role:'Soft Support',value:16.27,games:10},
      {name:'krinzhik',avatar:'https://avatars.steamstatic.com/64eb359a20d8c4bc21791b77865ae45883b790ce_medium.jpg',team:'Slavic Underdogs',role:'Hard Support',value:14.05,games:10},
    ],
    top: [
      {name:'Mangekyou',avatar:'https://avatars.steamstatic.com/4e4f276aa33039e48ec2e5cd5c92b05ac160fffb_medium.jpg',team:'Slavic Underdogs',role:'Offlane',value:16.98,games:8},
      {name:'Maheshwara',avatar:'https://avatars.steamstatic.com/e27e2f118c096330b068a9dbcfcc0a4818546d9d_medium.jpg',team:'Voodoo Monkey',role:'Offlane',value:16.71,games:12},
      {name:'BUblinek',avatar:'https://avatars.steamstatic.com/7a348e80ad00a923f1e213d5005e1fd4a32b7f60_medium.jpg',team:'Bubliny Team',role:'Soft Support',value:16.27,games:10},
      {name:'godspell',avatar:'https://avatars.steamstatic.com/b0d2dd817730ea77082b64a6aae313e542274e6a_medium.jpg',team:'Mechaniczne Bestie',role:'Mid',value:14.91,games:14},
      {name:'dassem',avatar:'https://avatars.steamstatic.com/8d0cc69cabdba240bf4ae9d15cacc39231d64bf7_medium.jpg',team:'Aniołki Andrzeja',role:'Mid',value:14.67,games:9},
    ],
    records: [
      {key:'kills',value:33,text:'33',name:'Fey',avatar:'https://avatars.steamstatic.com/59439e2267fe5b30897bc5444400c61fed5efb6d_medium.jpg',team:'Team Poland',heroId:39,at:1773598251000},
      {key:'assists',value:42,text:'42',name:'SenNy Sensi',avatar:null,team:'Bubliny Team',heroId:87,at:1774555299000},
      {key:'gpm',value:1021,text:'1021',name:'Chomik',avatar:'https://avatars.steamstatic.com/66592a5107fe2036048960cba16d7e9bdb5c076e_medium.jpg',team:'Legendy Legendy',heroId:73,at:1775153468000},
      {key:'heroDamage',value:91705,text:'91.7k',name:'Szajtek',avatar:'https://avatars.steamstatic.com/f6461afd998b6132dd03e40355c60c852085f150_medium.jpg',team:'Bociarnia',heroId:145,at:1771356880000},
      {key:'netWorth',value:48393,text:'48.4k',name:'Maduro',avatar:'https://avatars.steamstatic.com/e732786af72d5dedf0d8e574ff84064944e48bc8_medium.jpg',team:'Dicaprio',heroId:1,at:1772651525000},
      {key:'lastHits',value:839,text:'839',name:'Yosantaha',avatar:'https://avatars.steamstatic.com/17f9235455661d432b4148ebce95f550a6eaca57_medium.jpg',team:'Kotwica Gaming',heroId:8,at:1771436033000},
      {key:'xpm',value:1422,text:'1422',name:'Drega',avatar:'https://avatars.steamstatic.com/e557fbe113ffed0626a0a0897f6af189b77718f7_medium.jpg',team:'Power Rangers',heroId:63,at:1774460209000},
      {key:'towerDamage',value:29149,text:'29.1k',name:'Spamm3r',avatar:'https://avatars.steamstatic.com/822ef1cc0a887241ac0387322bd5c61fe6fabd02_medium.jpg',team:'PD2IH Junior',heroId:48,at:1774556888000},
      {key:'heroHealing',value:42716,text:'42.7k',name:'Cooltysta',avatar:'https://avatars.steamstatic.com/f524e1b272d73a6e5d273df9542e940eded5af16_medium.jpg',team:'OGC',heroId:30,at:1771528185000},
      {key:'wards',value:64,text:'64',name:'BlinGG',avatar:'https://avatars.steamstatic.com/d751b0072f97767d4d5996e9f42a9f716195e243_medium.jpg',team:'Voodoo Monkey',heroId:87,at:1773255974000},
      {key:'stacks',value:27,text:'27',name:'Chomik',avatar:'https://avatars.steamstatic.com/66592a5107fe2036048960cba16d7e9bdb5c076e_medium.jpg',team:'Legendy Legendy',heroId:73,at:1775153468000},
    ],
    heroes: [
      {heroId:70,picks:25,wins:14,bans:51},
      {heroId:11,picks:15,wins:9,bans:60},
      {heroId:64,picks:27,wins:12,bans:47},
      {heroId:47,picks:18,wins:11,bans:51},
      {heroId:39,picks:25,wins:10,bans:42},
    ],
  },
  wiosenna: {
    games: 163,
    roles: [
      {name:'Saint',avatar:'https://avatars.steamstatic.com/d989b4fb57e574420707478c7106be5b1b647f19_medium.jpg',team:'Bociarnia Junior',role:'Carry',value:16.07,games:21},
      {name:'Zys',avatar:'https://avatars.steamstatic.com/9eb187dbbad5aa4133ec9989de1b91b0dc12aba8_medium.jpg',team:'Keo Esports',role:'Mid',value:18.84,games:19},
      {name:'Obstacle',avatar:'https://avatars.steamstatic.com/e732786af72d5dedf0d8e574ff84064944e48bc8_medium.jpg',team:'Gang sylwka',role:'Offlane',value:17.48,games:27},
      {name:'pavlo_denys',avatar:'https://avatars.steamstatic.com/c9180f93ac892fa7d078f5946239d049e987e3b6_medium.jpg',team:'Samci Savci',role:'Soft Support',value:13.11,games:14},
      {name:'Tabaluga101',avatar:'https://avatars.steamstatic.com/58382c17c7cc9012289637ecedefe369701f1bc6_medium.jpg',team:'Czosnek',role:'Hard Support',value:12.48,games:17},
    ],
    top: [
      {name:'Zys',avatar:'https://avatars.steamstatic.com/9eb187dbbad5aa4133ec9989de1b91b0dc12aba8_medium.jpg',team:'Keo Esports',role:'Mid',value:18.84,games:19},
      {name:'white',avatar:'https://avatars.steamstatic.com/12b398ebb4f4aa2c24ac788a3616edcc77222749_medium.jpg',team:'Puck It!',role:'Mid',value:18.33,games:15},
      {name:'Obstacle',avatar:'https://avatars.steamstatic.com/e732786af72d5dedf0d8e574ff84064944e48bc8_medium.jpg',team:'Gang sylwka',role:'Offlane',value:17.48,games:27},
      {name:'Saint',avatar:'https://avatars.steamstatic.com/d989b4fb57e574420707478c7106be5b1b647f19_medium.jpg',team:'Bociarnia Junior',role:'Carry',value:16.07,games:21},
      {name:'ICEMAN',avatar:'https://avatars.steamstatic.com/8d0cc69cabdba240bf4ae9d15cacc39231d64bf7_medium.jpg',team:'Agresywny Pilates',role:'Mid',value:15.88,games:20},
    ],
    records: [
      {key:'kills',value:35,text:'35',name:'Saint',avatar:'https://avatars.steamstatic.com/d989b4fb57e574420707478c7106be5b1b647f19_medium.jpg',team:'Bociarnia Junior',heroId:21,at:1783100831000},
      {key:'assists',value:55,text:'55',name:'Kapik_pl',avatar:'https://avatars.steamstatic.com/7a698abf16b1c7236a47725577e6476af133de2d_medium.jpg',team:'Bociarnia Junior',heroId:83,at:1783100831000},
      {key:'gpm',value:980,text:'980',name:'Obstacle',avatar:'https://avatars.steamstatic.com/e732786af72d5dedf0d8e574ff84064944e48bc8_medium.jpg',team:'Gang sylwka',heroId:1,at:1783879845000},
      {key:'heroDamage',value:120808,text:'120.8k',name:'Saint',avatar:'https://avatars.steamstatic.com/d989b4fb57e574420707478c7106be5b1b647f19_medium.jpg',team:'Bociarnia Junior',heroId:21,at:1783100831000},
      {key:'netWorth',value:68625,text:'68.6k',name:'Norikss',avatar:'https://avatars.steamstatic.com/5b8825b34c5d77b00c3a18897f2f1175fa0e0e57_medium.jpg',team:'mid diff',heroId:6,at:1780770820000},
      {key:'lastHits',value:1310,text:'1310',name:'Norikss',avatar:'https://avatars.steamstatic.com/5b8825b34c5d77b00c3a18897f2f1175fa0e0e57_medium.jpg',team:'mid diff',heroId:6,at:1780770820000},
      {key:'xpm',value:1423,text:'1423',name:'Obstacle',avatar:'https://avatars.steamstatic.com/e732786af72d5dedf0d8e574ff84064944e48bc8_medium.jpg',team:'Gang sylwka',heroId:54,at:1784476912000},
      {key:'towerDamage',value:46423,text:'46.4k',name:'Nawle',avatar:'https://avatars.steamstatic.com/e2b0fbb589d525edb4b096c1214873414de27ba7_medium.jpg',team:'Chrupek zamknij się',heroId:80,at:1783019581000},
      {key:'heroHealing',value:57462,text:'57.5k',name:'Tabaluga101',avatar:'https://avatars.steamstatic.com/58382c17c7cc9012289637ecedefe369701f1bc6_medium.jpg',team:'Czosnek',heroId:111,at:1782064761000},
      {key:'wards',value:86,text:'86',name:'Cleam',avatar:'https://avatars.steamstatic.com/d031a98c140ddbe167689fbe230f08ac51594d6b_medium.jpg',team:'Bociarnia Junior',heroId:37,at:1780770820000},
      {key:'stacks',value:26,text:'26',name:'Choc D',avatar:'https://avatars.steamstatic.com/4357042e367a2d27aaab0bd011a7bfc33d677ecd_medium.jpg',team:'Czosnek',heroId:79,at:1783274820000},
    ],
    heroes: [
      {heroId:128,picks:51,wins:26,bans:70},
      {heroId:6,picks:32,wins:15,bans:79},
      {heroId:31,picks:51,wins:30,bans:53},
      {heroId:2,picks:50,wins:28,bans:49},
      {heroId:39,picks:14,wins:8,bans:83},
    ],
  },
};
