// 把裝備欄位整理成：身上的護甲、盾牌、所有生效物品（AC、豁免、抗性等由各計算各自彙整）
import { ARMOUR_MAP, SHIELD_AC, type ArmourType } from '../data/armour';
import { ITEM_MAP, type ItemDef } from '../data/items';
import type { Equipment } from '../store/build';

export interface GearArmour {
  name: string;
  type: ArmourType;
  /** 基礎 AC（含魔法加值） */
  ac: number;
  /** 一般護甲另選的 +N（具名護甲為 0，已含在 ac） */
  bonus: number;
  fullDex?: boolean;
  stealthDis?: boolean;
  /** 沒有擅長組別：任何人都能穿，遊戲判定為未著甲 */
  anyone?: boolean;
}

export interface Gear {
  items: ItemDef[];
  armour?: GearArmour;
  /** 盾牌 AC（0 = 沒有盾牌） */
  shieldAc: number;
  shieldName?: string;
  /** 遊戲的「未著甲且未持盾」：防禦護腕、骨刺靴等才生效 */
  unarmouredOk: boolean;
}

/** 依欄位順序列出（主手、遠程、副手、頭盔、披風、護甲、手套、靴子、護身符、戒指、靈藥） */
export const ITEM_FIELDS = [
  'weapon', 'ranged', 'offhand', 'head', 'cloak', 'body', 'hands', 'feet', 'neck', 'ring1', 'ring2', 'elixir',
] as const;
export type ItemField = (typeof ITEM_FIELDS)[number];

export function resolveGear(eq: Equipment): Gear {
  const items = ITEM_FIELDS.map((f) => (eq[f] ? ITEM_MAP[eq[f]!] : undefined)).filter(
    (i): i is ItemDef => !!i,
  );
  const body = eq.body ? ITEM_MAP[eq.body] : undefined;
  let armour: GearArmour | undefined;
  if (body?.armour) {
    armour = { name: body.name, bonus: 0, ...body.armour };
  } else if (!body && eq.armourId && ARMOUR_MAP[eq.armourId]) {
    const a = ARMOUR_MAP[eq.armourId];
    armour = { name: a.name, type: a.type, ac: a.ac, bonus: eq.armourBonus ?? 0, stealthDis: a.stealthDis };
  }
  const off = eq.offhand ? ITEM_MAP[eq.offhand] : undefined;
  let shieldAc = 0;
  let shieldName: string | undefined;
  if (off?.shieldAc) {
    shieldAc = off.shieldAc;
    shieldName = off.name;
  } else if (eq.shield) {
    shieldAc = SHIELD_AC + (eq.shieldBonus ?? 0);
    shieldName = '盾牌';
  }
  return {
    items,
    armour,
    shieldAc,
    shieldName,
    unarmouredOk: (!armour || !!armour.anyone) && shieldAc === 0,
  };
}

/** 加總物品的數值欄位 */
export function sumItems(items: ItemDef[], f: (i: ItemDef) => number | undefined): number {
  return items.reduce((n, i) => n + (f(i) ?? 0), 0);
}
