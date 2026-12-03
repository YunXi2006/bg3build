// 影響屬性值的裝備、靈藥與失落之鏡：數值取自遊戲 Armor.txt／Status_BOOST.txt／Passive.txt，
// 名稱對照官方繁體中文語言檔、物品對應以 bg3.wiki 的物品 UID 確認
//   set = AbilityOverrideMinimum（屬性至少為此值）
//   add/max = Ability(屬性, 加值, 上限)（加完不超過上限；原本已超過上限則不變）

import type { AbilityKey } from '../types';

export type ItemSlot = 'hands' | 'head' | 'neck' | 'elixir';

export interface AbilityEffect {
  ability: AbilityKey;
  set?: number;
  add?: number;
  max?: number;
}

export interface AbilityItemDef {
  id: string;
  name: string;
  nameEn: string;
  slot: ItemSlot;
  effects: AbilityEffect[];
  /** 攻擊擲骰加值（敏捷手套 RollBonus(Attack, 1)） */
  attackBonus?: number;
  /** 其他效果說明 */
  note?: string;
}

export const SLOT_NAME: Record<ItemSlot, string> = {
  hands: '手套',
  head: '頭飾',
  neck: '護身符',
  elixir: '靈藥',
};

export const ABILITY_ITEMS: AbilityItemDef[] = [
  { id: 'gauntlets-hill-giant', name: '山丘巨人的力量鐵手套', nameEn: 'Gauntlets of Hill Giant Strength', slot: 'hands',
    effects: [{ ability: 'STR', set: 23 }], note: '力量豁免檢定 +1' },
  { id: 'gloves-of-dexterity', name: '敏捷手套', nameEn: 'Gloves of Dexterity', slot: 'hands',
    effects: [{ ability: 'DEX', set: 18 }], attackBonus: 1, note: '攻擊擲骰 +1' },
  { id: 'gloves-of-soul-catching', name: '靈魂捕捉手套', nameEn: 'Gloves of Soul Catching', slot: 'hands',
    effects: [{ ability: 'CON', add: 2, max: 20 }] },
  { id: 'headband-of-intellect', name: '智力頭巾', nameEn: 'Headband of Intellect', slot: 'head',
    effects: [{ ability: 'INT', set: 19 }] },
  { id: 'birthright', name: '天賦神權', nameEn: 'Birthright', slot: 'head',
    effects: [{ ability: 'CHA', add: 2, max: 22 }] },
  { id: 'amulet-greater-health', name: '高等生命護符', nameEn: 'Amulet of Greater Health', slot: 'neck',
    effects: [{ ability: 'CON', set: 23 }], note: '體質豁免檢定優勢' },
  { id: 'khalids-gift', name: '卡利德的禮物', nameEn: "Khalid's Gift", slot: 'neck',
    effects: [{ ability: 'WIS', add: 1, max: 21 }] },
  { id: 'elixir-hill-giant', name: '山丘巨人力量靈藥', nameEn: 'Elixir of Hill Giant Strength', slot: 'elixir',
    effects: [{ ability: 'STR', set: 21 }], note: '持續到長休' },
  { id: 'elixir-cloud-giant', name: '雲巨人力量靈藥', nameEn: 'Elixir of Cloud Giant Strength', slot: 'elixir',
    effects: [{ ability: 'STR', set: 27 }], note: '持續到長休' },
];

export const ABILITY_ITEM_MAP: Record<string, AbilityItemDef> = Object.fromEntries(
  ABILITY_ITEMS.map((i) => [i.id, i]),
);

/** 失落之鏡（莎爾試煉）：永久 +2 選定屬性，上限 24 */
export const MIRROR_OF_LOSS = { name: '失落之鏡', add: 2, max: 24 };

export function itemEffectText(item: AbilityItemDef, abilityName: (a: AbilityKey) => string): string {
  const parts = item.effects.map((e) =>
    e.set !== undefined ? `${abilityName(e.ability)}變為 ${e.set}` : `${abilityName(e.ability)} +${e.add}（上限 ${e.max}）`,
  );
  if (item.note) parts.push(item.note);
  return parts.join('，');
}
