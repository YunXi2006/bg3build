// BG3 法術習得規則：戲法數、已知／準備法術數、可習得的最高環數

import type { AbilityKey, CasterType, SpellSchool } from '../types';
import { CLASS_MAP } from '../data/classes';
import { PACT_MAGIC } from '../data/progressions';

/** 以法師法術表施法的子職業（三分之一施法者） */
export const THIRD_CASTER_SUBCLASSES: Record<string, string> = {
  'eldritch-knight': '奧法騎士',
  'arcane-trickster': '詭術師',
};

export interface ClassLevelEntry {
  classId: string;
  level: number;
  subclassId?: string;
}

export interface CasterInfo {
  classId: string;
  className: string;
  level: number;
  /** 從哪個職業的法術表選法術（奧法騎士／詭術師 = wizard） */
  listClassId: string;
  ability: AbilityKey;
  casterType: CasterType;
  /** known = 升級時習得；prepared = 長休後從整張法術表準備 */
  mode: 'known' | 'prepared';
  cantrips: number;
  spells: number;
  maxSpellLevel: number;
  /** 法師：升級時學進法術書的數量（超出部分視為抄寫卷軸） */
  spellbook?: number;
  /** 奧法騎士／詭術師：限定學派，以及目前最多能有幾個「其他學派」法術 */
  schoolRule?: { schools: SpellSchool[]; maxOther: number };
  note?: string;
}

/**
 * 三分之一施法者的學派限制（BG3）：3、8 級各一個任意學派的選擇，
 * 之後每次「替換法術」都能換成任意學派，所以上限隨等級放寬
 */
const SCHOOL_RULES: Record<string, { schools: SpellSchool[]; anyAt: number[]; swapsAt: number[] }> = {
  'eldritch-knight': { schools: ['防護', '塑能'], anyAt: [3, 8], swapsAt: [4, 5, 6, 7, 8, 9, 10, 11, 12] },
  'arcane-trickster': { schools: ['惑控', '幻術'], anyAt: [3, 8], swapsAt: [4, 5, 6, 7, 8, 9, 12] },
};

const isThirdSubclass = (c: ClassLevelEntry) =>
  !!c.subclassId && c.subclassId in THIRD_CASTER_SUBCLASSES;

export function effectiveCasterType(c: ClassLevelEntry): CasterType {
  const cls = CLASS_MAP[c.classId];
  if (!cls) return 'none';
  if (cls.casterType !== 'none') return cls.casterType;
  return isThirdSubclass(c) ? 'third' : 'none';
}

/** [起始等級, 數量] 階梯表 */
function step(level: number, table: [number, number][]): number {
  let v = 0;
  for (const [lv, n] of table) if (level >= lv) v = n;
  return v;
}

const CANTRIPS: Record<string, [number, number][]> = {
  bard: [[1, 2], [4, 3], [10, 4]],
  cleric: [[1, 3], [4, 4], [10, 5]],
  druid: [[1, 2], [4, 3], [10, 4]],
  sorcerer: [[1, 4], [4, 5], [10, 6]],
  warlock: [[1, 2], [4, 3], [10, 4]],
  wizard: [[1, 3], [4, 4], [10, 5]],
  'eldritch-knight': [[3, 2], [10, 3]],
  // 法師之手另外免費給（見 subclassSpells），不算在此
  'arcane-trickster': [[3, 2], [10, 3]],
};

/** 習得法術數（索引 = 職業等級-1） */
const KNOWN: Record<string, number[]> = {
  // 10 級的兩個魔法秘密另列為選擇（見 subclassSpells），不算在此
  bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13],
  sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12],
  warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11],
  ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7],
  'eldritch-knight': [0, 0, 3, 4, 4, 4, 6, 7, 7, 8, 9, 9],
  'arcane-trickster': [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8],
};

const NOTES: Record<string, string> = {
  wizard: '點清單把法術學進法術書（1 級 6 個，之後每級 2 個；超過的視為抄寫卷軸，每環 50 金幣），再點上方的法術書切換要準備哪些。',
  warlock: '11 級的玄奧秘法（6 環，每長休一次）在下方另外選擇，不佔法術名額。',
  'eldritch-knight': '法術限定防護與塑能學派；3、8 級各可選一個任意學派，之後每級的替換法術也能換成任意學派。',
  'arcane-trickster': '法術限定惑控與幻術學派；3、8 級各可選一個任意學派，之後部分等級的替換法術也能換成任意學派。法師之手免費獲得。',
};

/** 以單一職業進度計算可習得的最高環數（身兼多職時法術位共用，但習得上限各自計算） */
export function maxSpellLevelFor(type: CasterType, level: number): number {
  switch (type) {
    case 'full':
      return Math.min(6, Math.ceil(level / 2));
    case 'half':
      return level < 2 ? 0 : level < 5 ? 1 : level < 9 ? 2 : 3;
    case 'third':
      return level < 3 ? 0 : level < 7 ? 1 : 2;
    case 'pact':
      return PACT_MAGIC[level - 1]?.slotLevel ?? 0;
    default:
      return 0;
  }
}

export function getCasterInfo(
  c: ClassLevelEntry,
  mods: Record<AbilityKey, number>,
): CasterInfo | null {
  const cls = CLASS_MAP[c.classId];
  const type = effectiveCasterType(c);
  if (!cls || type === 'none') return null;

  const third = cls.casterType === 'none' && type === 'third';
  const ability: AbilityKey = third ? 'INT' : cls.spellcastingAbility ?? 'INT';
  const ruleKey = third ? c.subclassId! : c.classId;
  const cantrips = step(c.level, CANTRIPS[ruleKey] ?? []);
  const maxSpellLevel = maxSpellLevelFor(type, c.level);
  const mod = mods[ability];

  let mode: 'known' | 'prepared' = 'known';
  let spells: number;
  if (third) {
    spells = KNOWN[ruleKey]?.[c.level - 1] ?? 0;
  } else if (KNOWN[c.classId]) {
    spells = KNOWN[c.classId][c.level - 1] ?? 0;
  } else {
    mode = 'prepared';
    spells =
      c.classId === 'paladin'
        ? c.level >= 2 ? Math.max(1, Math.floor(c.level / 2) + mod) : 0
        : Math.max(1, c.level + mod);
  }
  if (maxSpellLevel === 0) spells = 0;
  if (cantrips === 0 && spells === 0) return null;

  const rule = third ? SCHOOL_RULES[ruleKey] : undefined;
  const schoolRule = rule && {
    schools: rule.schools,
    maxOther:
      rule.anyAt.filter((lv) => lv <= c.level).length + rule.swapsAt.filter((lv) => lv <= c.level).length,
  };

  return {
    classId: c.classId,
    className: third ? `${cls.name}（${THIRD_CASTER_SUBCLASSES[c.subclassId!]}）` : cls.name,
    level: c.level,
    listClassId: third ? 'wizard' : c.classId,
    ability,
    casterType: type,
    mode,
    cantrips,
    spells,
    maxSpellLevel,
    ...(c.classId === 'wizard' ? { spellbook: 6 + 2 * (c.level - 1) } : {}),
    ...(schoolRule ? { schoolRule } : {}),
    note: NOTES[ruleKey],
  };
}

export function getCasters(
  classLevels: ClassLevelEntry[],
  mods: Record<AbilityKey, number>,
): CasterInfo[] {
  return classLevels
    .map((c) => getCasterInfo(c, mods))
    .filter((x): x is CasterInfo => x !== null);
}
