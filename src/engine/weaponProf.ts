// 武器擅長：遊戲 Progressions.lsx（職業、子職業、種族）的 Proficiency(...) 與專長、裝備的被動。
// 補丁覆寫（GustavX）優先：牧師主職業是簡易武器 + 釘頭錘 + 連枷，兼職牧師只有釘頭錘與連枷。
// 未擅長的武器：攻擊擲骰不加擅長加值、不能用武器動作。
import { WEAPONS } from '../data/weapons';
import { ITEM_MAP } from '../data/items';
import type { Equipment } from '../store/build';

type Prof = 'simple' | 'martial' | string;

const DRUID = ['club', 'dagger', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'spear'];
const ARCANE = ['dagger', 'quarterstaff', 'light-crossbow'];
const ROGUISH = ['simple', 'hand-crossbow', 'longsword', 'rapier', 'shortsword'];

/** 第一個職業（遊戲 IsMulticlass 為 false 的 Progression） */
const CLASS_WEAPONS: Record<string, Prof[]> = {
  barbarian: ['simple', 'martial'],
  fighter: ['simple', 'martial'],
  paladin: ['simple', 'martial'],
  ranger: ['simple', 'martial'],
  bard: ROGUISH,
  rogue: ROGUISH,
  cleric: ['simple', 'morningstar', 'flail'],
  druid: DRUID,
  monk: ['simple', 'shortsword'],
  sorcerer: ARCANE,
  wizard: ARCANE,
  warlock: ['simple'],
};

/** 兼職（IsMulticlass 為 true 的 Progression；沒有列出的職業兼職不給武器擅長） */
const MULTICLASS_WEAPONS: Record<string, Prof[]> = {
  barbarian: ['simple', 'martial'],
  fighter: ['simple', 'martial'],
  paladin: ['simple', 'martial'],
  ranger: ['simple', 'martial'],
  monk: ['simple', 'shortsword'],
  warlock: ['simple'],
  cleric: ['morningstar', 'flail'],
};

const SUBCLASS_WEAPONS: Record<string, { level: number; profs: Prof[] }> = {
  'cleric:death': { level: 1, profs: ['martial'] },
  'cleric:tempest': { level: 1, profs: ['martial'] },
  'cleric:war': { level: 1, profs: ['martial'] },
  'warlock:hexblade': { level: 1, profs: ['martial'] },
  'bard:valour': { level: 3, profs: ['martial'] },
  'bard:swords': { level: 3, profs: ['scimitar'] },
  'wizard:bladesinging': { level: 2, profs: ['dagger', 'sickle', 'shortsword', 'rapier', 'scimitar', 'longsword'] },
};

/** 種族（人類民兵、精靈武器訓練、卓爾武器訓練、矮人戰鬥訓練、吉斯洋基武術天才） */
const RACE_WEAPONS: Record<string, Prof[]> = {
  human: ['spear', 'pike', 'halberd', 'glaive'],
  'half-elf': ['spear', 'pike', 'halberd', 'glaive'],
  elf: ['longsword', 'shortsword', 'longbow', 'shortbow'],
  drow: ['rapier', 'shortsword', 'hand-crossbow'],
  dwarf: ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'],
  githyanki: ['shortsword', 'longsword', 'greatsword'],
};

export interface WeaponProfInput {
  firstClassId?: string;
  classLevels: { classId: string; subclassId?: string; level: number }[];
  raceId?: string;
  /** 武器大師選的武器 */
  featWeapons: string[];
  equipment?: Equipment;
}

export function weaponProficiencies(input: WeaponProfInput): Set<string> {
  const out = new Set<string>();
  const add = (list: Prof[] | undefined) => list?.forEach((p) => out.add(p));
  for (const c of input.classLevels) {
    add(c.classId === input.firstClassId ? CLASS_WEAPONS[c.classId] : MULTICLASS_WEAPONS[c.classId]);
    const sub = c.subclassId ? SUBCLASS_WEAPONS[`${c.classId}:${c.subclassId}`] : undefined;
    if (sub && c.level >= sub.level) add(sub.profs);
  }
  if (input.raceId) add(RACE_WEAPONS[input.raceId]);
  add(input.featWeapons);
  // 裝備給的擅長（刀劍精通手套等）
  for (const id of Object.values(input.equipment ?? {})) {
    if (typeof id === 'string') add(ITEM_MAP[id]?.weaponProfs);
  }
  // 展開成具體武器
  const res = new Set<string>();
  for (const w of WEAPONS) {
    if (w.id === 'unarmed' || out.has(w.id) || (w.category && out.has(w.category))) res.add(w.id);
  }
  return res;
}
