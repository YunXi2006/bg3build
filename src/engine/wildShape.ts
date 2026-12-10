// 荒野形態：形態屬性、AC、生命值與攻擊（DPR 面板與承傷面板共用）
import type { AbilityKey } from '../types';
import type { DerivedCharacter } from './derive';
import { ITEM_MAP } from '../data/items';
import { WILD_SHAPES, wildShapeHp, wildShapeScalingDie, type WildShapeForm } from '../data/wildShapes';

const mod = (score: number) => Math.floor((score - 10) / 2);
type Physical = Extract<AbilityKey, 'STR' | 'DEX' | 'CON'>;

export interface WildShapeInfo {
  druidLevel: number;
  moon: boolean;
}

export function wildShapeInfo(ch: DerivedCharacter): WildShapeInfo | null {
  const druid = ch.classLevels.find((c) => c.classId === 'druid');
  if (!druid || druid.level < 2) return null;
  return { druidLevel: druid.level, moon: druid.subclassId === 'moon' };
}

export function availableForms(info: WildShapeInfo): WildShapeForm[] {
  return WILD_SHAPES.filter((f) => f.level <= info.druidLevel && (!f.moon || info.moon));
}

export interface FormStats {
  scores: Record<Physical, number>;
  mods: Record<Physical, number>;
  ac: number;
  hp: number;
  /** 屬性被靈藥拉高的說明 */
  elixirNote?: string;
}

/**
 * 形態取代力量、敏捷、體質；裝備併入形態不生效，但靈藥（遊戲 AbilityOverrideMinimum 狀態）仍有效。
 * AC = 形態 Armor 值 + 形態敏捷調整值（形態沒有護甲類型）。
 */
export function formStats(form: WildShapeForm, info: WildShapeInfo, elixirId?: string): FormStats {
  const scores: Record<Physical, number> = { STR: form.str, DEX: form.dex, CON: form.con };
  let elixirNote: string | undefined;
  const elixir = elixirId ? ITEM_MAP[elixirId] : undefined;
  for (const e of elixir?.effects ?? []) {
    const ab = e.ability as Physical;
    if (e.set !== undefined && ab in scores && e.set > scores[ab]) {
      scores[ab] = e.set;
      elixirNote = `${elixir!.name}：${ab === 'STR' ? '力量' : ab === 'DEX' ? '敏捷' : '體質'} ${e.set}`;
    }
  }
  const mods = { STR: mod(scores.STR), DEX: mod(scores.DEX), CON: mod(scores.CON) };
  return { scores, mods, ac: form.baseAc + mods.DEX, hp: wildShapeHp(form, info.druidLevel), elixirNote };
}

export interface FormAttack {
  attackBonus: number;
  /** 武器骰（兇蠻打手、巨武器戰鬥只作用在這裡） */
  weaponDice: string;
  /** 升級加骰與附加傷害骰，致命一擊時加倍 */
  perHitDice: string;
  flatBonus: number;
  attacks: number;
  /** 攻擊次數的來源說明 */
  attacksNote: string;
  tavern: boolean;
  /** 酒館毆鬥者加在幾段傷害上 */
  tavernSegments: number;
  isWeapon: boolean;
  abilityMod: number;
  scalingDie: string;
}

/**
 * 荒野打擊（德魯伊 5 級）：形態攻擊後再攻擊一次；精通荒野打擊（10 級）：再攻擊兩次。
 * bg3.wiki 實測：其他職業的額外攻擊與荒野打擊疊加，共 3 次。
 * 酒館毆鬥者（遊戲 TavernBrawler）：徒手攻擊命中 +力量調整值；
 * 野獸形態（風、火、水元素執政官除外）每段傷害 +力量調整值（DamageBonus，雷地拳的鈍擊與雷鳴各加一次）。
 */
export function formAttack(
  form: WildShapeForm,
  stats: FormStats,
  info: WildShapeInfo,
  opts: { profBonus: number; martialExtraAttack: boolean; tavernBrawler: boolean; duelling?: boolean },
): FormAttack {
  const a = form.attack;
  const isWeapon = !!a.weapon;
  const abilityMod = a.weapon?.finesse ? Math.max(stats.mods.STR, stats.mods.DEX) : stats.mods.STR;
  const enchant = a.weapon?.bonus ?? 0;
  const tavern = opts.tavernBrawler && !isWeapon;
  const tavernSegments = tavern ? 1 + (a.extra?.length ?? 0) : 0;
  const scalingDie = wildShapeScalingDie(a.scaling, info.druidLevel);

  let attacks = 1;
  let attacksNote = '';
  if (info.druidLevel >= 10) {
    attacks = 3;
    attacksNote = '精通荒野打擊';
  } else if (info.druidLevel >= 5) {
    attacks = opts.martialExtraAttack ? 3 : 2;
    attacksNote = opts.martialExtraAttack ? '荒野打擊與額外攻擊疊加' : '荒野打擊';
  } else if (opts.martialExtraAttack) {
    attacks = 2;
    attacksNote = '額外攻擊';
  }

  return {
    attackBonus: abilityMod + opts.profBonus + enchant + (tavern ? stats.mods.STR : 0),
    weaponDice: a.dice,
    perHitDice: [scalingDie, ...(a.extra ?? []).map((e) => e.dice)].filter(Boolean).join('+'),
    flatBonus:
      abilityMod + enchant + (a.flat ?? 0) + tavernSegments * stats.mods.STR +
      (opts.duelling && isWeapon && form.id !== 'myrmidon-water' ? 2 : 0),
    attacks,
    attacksNote,
    tavern,
    tavernSegments,
    isWeapon,
    abilityMod,
    scalingDie,
  };
}
