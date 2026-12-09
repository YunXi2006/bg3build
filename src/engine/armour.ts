// 護甲擅長與 AC 計算
// 擅長來源取自遊戲 Progressions.lsx 與 Passive.txt：
//   首職業給完整清單；兼職（非首職業）只給部分：
//   戰士、聖武士、遊俠、牧師、德魯伊 → 輕甲、中甲、盾牌；野蠻人 → 盾牌；吟遊詩人、遊蕩者、魔導士 → 輕甲
//   子職業：生命／自然／暴風／戰爭領域 → 重甲；勇氣學院 3 級 → 中甲、盾牌；劍舞學院 3 級 → 中甲；
//           劍詠者 2 級 → 輕甲；咒劍士 1 級 → 中甲、盾牌
//   種族：人類、半精靈 → 輕甲、盾牌；盾矮人、吉斯洋基人 → 輕甲、中甲
//   專長：輕甲運用 → 輕甲；中甲運用 → 中甲、盾牌；重甲運用 → 重甲
//   遊俠宿敵「遊俠騎士」→ 重甲

import { CLASS_MAP } from '../data/classes';
import type { ArmourType } from '../data/armour';
import { resolveGear } from './gear';
import type { AbilityKey } from '../types';
import type { Equipment } from '../store/build';

export type ArmourProf = ArmourType | 'shield';

const CN_TO_PROF: Record<string, ArmourProf> = { 輕甲: 'light', 中甲: 'medium', 重甲: 'heavy', 盾牌: 'shield' };

const MULTICLASS_ARMOUR: Record<string, ArmourProf[]> = {
  fighter: ['light', 'medium', 'shield'],
  paladin: ['light', 'medium', 'shield'],
  ranger: ['light', 'medium', 'shield'],
  cleric: ['light', 'medium', 'shield'],
  druid: ['light', 'medium', 'shield'],
  barbarian: ['shield'],
  bard: ['light'],
  rogue: ['light'],
  warlock: ['light'],
};

const SUBCLASS_ARMOUR: Record<string, { level: number; profs: ArmourProf[] }> = {
  'cleric:life': { level: 1, profs: ['heavy'] },
  'cleric:nature': { level: 1, profs: ['heavy'] },
  'cleric:tempest': { level: 1, profs: ['heavy'] },
  'cleric:war': { level: 1, profs: ['heavy'] },
  'bard:valour': { level: 3, profs: ['medium', 'shield'] },
  'bard:swords': { level: 3, profs: ['medium'] },
  'wizard:bladesinging': { level: 2, profs: ['light'] },
  'warlock:hexblade': { level: 1, profs: ['medium', 'shield'] },
};

const RACE_ARMOUR: Record<string, ArmourProf[]> = {
  human: ['light', 'shield'],
  'half-elf': ['light', 'shield'],
  'shield-dwarf': ['light', 'medium'],
  githyanki: ['light', 'medium'],
};

const FEAT_ARMOUR: Record<string, ArmourProf[]> = {
  'lightly-armoured': ['light'],
  'moderately-armoured': ['medium', 'shield'],
  'heavily-armoured': ['heavy'],
};

export interface ArmourProfInput {
  firstClassId?: string;
  classLevels: { classId: string; level: number; subclassId?: string }[];
  raceId?: string;
  subraceId?: string;
  featIds: string[];
  /** 遊俠宿敵選擇（含 ranger-knight 即有重甲） */
  favouredEnemyIds: string[];
}

export function armourProficiencies(input: ArmourProfInput): Set<ArmourProf> {
  const out = new Set<ArmourProf>();
  const add = (list: ArmourProf[] | undefined) => list?.forEach((p) => out.add(p));

  for (const c of input.classLevels) {
    if (c.classId === input.firstClassId) {
      add((CLASS_MAP[c.classId]?.armor ?? []).map((a) => CN_TO_PROF[a]).filter(Boolean));
    } else {
      add(MULTICLASS_ARMOUR[c.classId]);
    }
    const sub = c.subclassId ? SUBCLASS_ARMOUR[`${c.classId}:${c.subclassId}`] : undefined;
    if (sub && c.level >= sub.level) add(sub.profs);
  }
  if (input.raceId) add(RACE_ARMOUR[input.raceId]);
  if (input.subraceId) add(RACE_ARMOUR[input.subraceId]);
  for (const f of input.featIds) add(FEAT_ARMOUR[f]);
  if (input.favouredEnemyIds.includes('ranger-knight')) out.add('heavy');
  return out;
}

export interface AcInput {
  mods: Record<AbilityKey, number>;
  equipment: Equipment;
  profs: Set<ArmourProf>;
  hasBarb: boolean;
  hasMonk: boolean;
  draconic: boolean;
  mediumArmourMaster: boolean;
  /** 有「戰鬥風格」特性（戰士、聖武士、遊俠） */
  hasFightingStyle: boolean;
}

export interface AcResult {
  ac: number;
  note: string;
  warnings: string[];
}

export function computeAc(input: AcInput): AcResult {
  const { mods, equipment: eq, profs } = input;
  const gear = resolveGear(eq);
  const armour = gear.armour;
  const shieldAc = gear.shieldAc;
  const shield = shieldAc > 0;
  const warnings: string[] = [];

  let ac: number;
  let note: string;
  if (armour) {
    const cap =
      armour.type === 'light' || armour.fullDex
        ? Infinity
        : armour.type === 'medium' ? (input.mediumArmourMaster ? 3 : 2) : 0;
    const dex = Math.min(mods.DEX, cap);
    ac = armour.ac + dex + armour.bonus;
    note = `${armour.name} ${armour.ac}${armour.bonus ? ` +${armour.bonus}` : ''}`;
    if (armour.type !== 'heavy') {
      note += ` + 敏捷${cap !== Infinity && mods.DEX > cap ? `（上限 +${cap}）` : ''}`;
    }
    if (!armour.anyone && !profs.has(armour.type)) {
      warnings.push(`未擅長${armour.type === 'light' ? '輕甲' : armour.type === 'medium' ? '中甲' : '重甲'}：攻擊擲骰、力量與敏捷檢定具劣勢，且無法施法。`);
    }
    if (input.hasFightingStyle && eq.defence) {
      ac += 1;
      note += ' + 防禦風格 1';
    }
  } else {
    // 未著甲：取最高的一種
    const options: { ac: number; note: string; noShield?: boolean }[] = [{ ac: 10 + mods.DEX, note: '10 + 敏捷' }];
    if (input.hasBarb) options.push({ ac: 10 + mods.DEX + mods.CON, note: '無甲防禦：10 + 敏捷 + 體質' });
    if (input.hasMonk && !shield) options.push({ ac: 10 + mods.DEX + mods.WIS, note: '無甲防禦：10 + 敏捷 + 感知', noShield: true });
    if (input.draconic) options.push({ ac: 13 + mods.DEX, note: '龍族韌皮：13 + 敏捷' });
    if (eq.mageArmour) options.push({ ac: 13 + mods.DEX, note: '魔法護甲：13 + 敏捷' });
    const best = options.reduce((a, b) => (b.ac > a.ac ? b : a));
    ac = best.ac;
    note = best.note;
    if (input.hasMonk && shield) warnings.push('武僧持盾無法使用無甲防禦與武術。');
  }
  if (shield) {
    ac += shieldAc;
    note += ` + ${gear.shieldName} ${shieldAc}`;
    if (!profs.has('shield')) warnings.push('未擅長盾牌：攻擊擲骰、力量與敏捷檢定具劣勢，且無法施法。');
  }
  // 物品的 AC 加值（守護戒指、魔網長袍、防禦護腕…）
  for (const i of gear.items) {
    const n = (i.ac ?? 0) + (gear.unarmouredOk ? i.unarmoured?.ac ?? 0 : 0);
    if (n) {
      ac += n;
      note += ` + ${i.name} ${n}`;
    }
  }
  return { ac, note, warnings };
}
