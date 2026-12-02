// 種族／子種族賦予的法術，以 bg3.wiki 遊戲內資料為準
// key：種族 id 或子種族 id；解鎖等級為「角色總等級」

import type { AbilityKey } from '../types';
import type { SpellChoiceDef, SpellGrantStep } from './subclassSpells';
import { DRAGONBORN_BREATH } from './breathWeapons';

export interface RaceSpellDef {
  name: string;
  ability: AbilityKey;
  grants: SpellGrantStep[];
  choices?: SpellChoiceDef[];
  /** 種族法術固定以此環位施放（未列出者以法術本身環位），不消耗法術位 */
  castLevels?: Record<string, number>;
  /** 個別法術使用不同屬性 */
  abilityOverride?: Record<string, AbilityKey>;
  note?: string;
}

const g = (level: number, ...spells: string[]): SpellGrantStep => ({ level, spells });

const DROW_MAGIC: RaceSpellDef = {
  name: '卓爾魔法', ability: 'CHA',
  grants: [g(1, 'dancing-lights'), g(3, 'faerie-fire'), g(5, 'darkness')],
  note: '妖火、黑暗術各每長休一次。',
};

const highElfCantrip = (name: string): RaceSpellDef => ({
  name, ability: 'INT', grants: [],
  choices: [{
    id: 'high-elf-cantrip', level: 1, count: 1, label: `${name}戲法（任選一個法師戲法）`,
    pool: { anyClass: true, minLevel: 0, maxLevel: 0, onlyClass: 'wizard' },
  }],
});

/** 龍裔吐息：以體質計算 DC，不消耗法術位 */
const dragonbornBreath = Object.fromEntries(
  Object.entries(DRAGONBORN_BREATH).map(([subraceId, breathId]) => [
    subraceId,
    { name: '龍裔吐息', ability: 'CON', grants: [g(1, breathId)], note: '動作，每短休一次；角色 6 級 3d6、11 級 4d6。' } as RaceSpellDef,
  ]),
);

export const RACE_SPELLS: Record<string, RaceSpellDef> = {
  ...dragonbornBreath,
  drow: DROW_MAGIC,
  'drow-half-elf': DROW_MAGIC,
  'high-elf': highElfCantrip('高等精靈'),
  'high-half-elf': highElfCantrip('高等半精靈'),
  'asmodeus-tiefling': {
    name: '地獄傳承', ability: 'CHA',
    grants: [g(1, 'produce-flame'), g(3, 'hellish-rebuke'), g(5, 'darkness')],
    castLevels: { 'hellish-rebuke': 2 },
    abilityOverride: { 'produce-flame': 'WIS' },
    note: '地獄斥責以 2 環施放；地獄斥責、黑暗術各每長休一次；燃火術的攻擊以睿知計算。',
  },
  'mephistopheles-tiefling': {
    name: '卡尼亞傳承', ability: 'CHA',
    grants: [g(1, 'mage-hand'), g(3, 'burning-hands'), g(5, 'flame-blade')],
    castLevels: { 'burning-hands': 2 },
    note: '燃燒之手以 2 環施放；燃燒之手、焰刃術各每長休一次。',
  },
  'zariel-tiefling': {
    name: '阿佛納斯傳承', ability: 'CHA',
    grants: [g(1, 'thaumaturgy'), g(3, 'searing-smite'), g(5, 'branding-smite')],
    castLevels: { 'searing-smite': 2 },
    note: '灼熱重擊以 2 環施放；灼熱重擊、烙印重擊各每長休一次。',
  },
  githyanki: {
    name: '吉斯洋基靈能', ability: 'INT',
    grants: [g(1, 'mage-hand'), g(3, 'jump'), g(5, 'misty-step')],
    note: '法師之手為隱形版本；三者各每長休一次。',
  },
  duergar: {
    name: '灰矮人魔法', ability: 'INT',
    grants: [g(3, 'enlarge-reduce'), g(5, 'invisibility')],
    note: '變巨術每長休一次（不需專注）；隱形術每場戰鬥一次。',
  },
  'forest-gnome': {
    name: '林地侏儒', ability: 'INT',
    grants: [g(1, 'speak-with-animals')],
    note: '動物交談每長休一次。',
  },
};
