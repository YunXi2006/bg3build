// 裝備資料：照遊戲的裝備欄位（頭盔、披風、護甲、手套、靴子、護身符、戒指、主手、副手、遠程武器），另加靈藥。
// 數值取自遊戲 Armor.txt／Weapon.txt／Passive.txt／Status_BOOST.txt（Boosts、PassivesOnEquip、StatusOnEquip），
// 名稱對照官方繁體中文語言檔、物品對應以 bg3.wiki 的物品 UID 確認。
//   屬性：set = AbilityOverrideMinimum（屬性至少為此值）；add/max = Ability(屬性, 加值, 上限)
//   沒有寫進結構化欄位的效果（施放法術、移動、狀態觸發…）放在 note。

import type { AbilityKey } from '../types';
import type { ArmourType } from './armour';
import type { DamageType, DefenceCond, TraitKind } from '../engine/defence';
import { GAME_ITEMS, HAND_RARITY } from './itemsGame';

/** 遊戲稀有度（官方中文：精良、稀有、珍奇、傳奇） */
export type Rarity = 'uncommon' | 'rare' | 'veryRare' | 'legendary';
export const RARITY_GROUPS: [Rarity | undefined, string][] = [
  ['legendary', '傳奇'], ['veryRare', '珍奇'], ['rare', '稀有'], ['uncommon', '精良'], [undefined, '其他'],
];

export type ItemSlot =
  | 'head' | 'cloak' | 'body' | 'hands' | 'feet' | 'neck' | 'ring'
  | 'weapon' | 'offhand' | 'ranged' | 'elixir';

export interface AbilityEffect {
  ability: AbilityKey;
  set?: number;
  add?: number;
  max?: number;
}

/** 有條件的附加傷害（D4 的 DPR 才會套用） */
export interface ItemDamage {
  /** 骰子或固定值，如 "1d6"、"2" */
  dice: string;
  type?: DamageType;
  /** 生效條件說明；沒有 = 武器攻擊常駐 */
  cond?: string;
}

export interface ItemDef {
  id: string;
  name: string;
  nameEn: string;
  slot: ItemSlot;
  rarity?: Rarity;
  effects?: AbilityEffect[];
  /** 具名護甲：基礎 AC 已含魔法加值 */
  armour?: {
    type: ArmourType;
    ac: number;
    /** 敏捷調整值不設上限（特製材料） */
    fullDex?: boolean;
    stealthDis?: boolean;
    /** 沒有護甲擅長組別：任何人都能穿，且遊戲判定為「未著甲」（防禦護腕等仍生效） */
    anyone?: boolean;
  };
  /** 具名盾牌的 AC（已含魔法加值） */
  shieldAc?: number;
  /** 武器：基本武器種類（data/weapons 的 id）與附魔加值 */
  weapon?: { base: string; bonus: number };
  /** AC 加值 */
  ac?: number;
  /** 不著甲也不持盾時才有的 AC／豁免加值 */
  unarmoured?: { ac?: number; saves?: number };
  /** 全部豁免檢定加值 */
  saves?: number;
  /** 單項豁免加值 */
  saveBonus?: Partial<Record<AbilityKey, number>>;
  /** 全部豁免 +1dN */
  saveDie?: number;
  /** 對抗法術的豁免加值 */
  spellSaves?: number;
  saveAdv?: AbilityKey[];
  /** 對抗法術的豁免具優勢 */
  spellSaveAdv?: boolean;
  /** 豁免劣勢（風險戒指：全部） */
  saveDis?: AbilityKey[];
  resist?: DamageType[];
  /** 武器攻擊的揮砍、穿刺、鈍擊傷害抗性（劍刃防護） */
  weaponResist?: boolean;
  /** 受到的所有傷害固定減少 */
  reduction?: number;
  /** 不會被致命一擊 */
  critImmune?: boolean;
  /** 對你的法術攻擊擲骰具劣勢 */
  spellAttackDis?: boolean;
  /** 狀態免疫（官方中文名） */
  immune?: string[];
  /** 攻擊擲骰加值（武器與法術都算） */
  attackBonus?: number;
  /** 只加法術攻擊擲骰 */
  spellAttack?: number;
  spellDc?: number;
  initiative?: number;
  /** 致命一擊範圍擴大（19 即觸發 = 1） */
  critRange?: number;
  damage?: ItemDamage[];
  /** 顯示在防禦面板的特性（反應、倒地保護等無法數值化的防禦效果） */
  trait?: { kind: TraitKind; text: string; cond?: DefenceCond };
  /** 給予的武器擅長（weapons 的 id，或 simple／martial） */
  weaponProfs?: string[];
  /** 其他效果說明 */
  note?: string;
}

export const SLOT_NAME: Record<ItemSlot, string> = {
  head: '頭盔',
  cloak: '披風',
  body: '護甲',
  hands: '手套',
  feet: '靴子',
  neck: '護身符',
  ring: '戒指',
  weapon: '主手',
  offhand: '副手',
  ranged: '遠程武器',
  elixir: '靈藥',
};

const ALL6: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

// 手選的常用終局物品（效果逐一對照遊戲資料手寫，含 DPR 用的條件傷害）
const HAND_ITEMS: ItemDef[] = [
  // ---- 頭盔 ----
  { id: 'helldusk-helmet', name: '黯獄頭盔', nameEn: 'Helldusk Helmet', slot: 'head',
    critImmune: true, spellSaves: 2, immune: ['目盲'], note: '黑暗視覺 12 公尺；可施放焚寂凝視' },
  { id: 'helm-of-balduran', name: '柏德安之盔', nameEn: 'Helm of Balduran', slot: 'head',
    ac: 1, saves: 1, critImmune: true, immune: ['震懾'], note: '每回合開始恢復 2 點生命值' },
  { id: 'hood-of-the-weave', name: '魔網兜帽', nameEn: 'Hood of the Weave', slot: 'head',
    spellDc: 2, spellAttack: 2 },
  { id: 'birthright', name: '天賦神權', nameEn: 'Birthright', slot: 'head',
    effects: [{ ability: 'CHA', add: 2, max: 22 }] },
  { id: 'headband-of-intellect', name: '智力頭巾', nameEn: 'Headband of Intellect', slot: 'head',
    effects: [{ ability: 'INT', set: 19 }] },
  { id: 'sarevoks-horned-helmet', name: '沙洛佛克的角盔', nameEn: "Sarevok's Horned Helmet", slot: 'head',
    saveBonus: { CON: 1 }, critRange: 1, immune: ['恐慌'], note: '黑暗視覺 3 公尺' },
  { id: 'dark-justiciar-helmet', name: '暗夜法官頭盔', nameEn: 'Dark Justiciar Helmet', slot: 'head',
    saveBonus: { CON: 1 }, spellSaves: 1, note: '處於遮蔽狀態時致命一擊所需點數 −1' },
  { id: 'grymskull-helm', name: '復仇侍衛頭骨盔', nameEn: 'Grymskull Helm', slot: 'head',
    critImmune: true, resist: ['火焰'], note: '可施放獵人印記' },
  { id: 'horns-of-the-berserker', name: '狂戰士的號角', nameEn: 'Horns of the Berserker', slot: 'head',
    damage: [{ dice: '2', type: '黯蝕', cond: '生命值未滿時的近戰與徒手攻擊' }],
    note: '攻擊已受傷的生物時攻擊擲骰 +2' },
  { id: 'circlet-of-hunting', name: '狩獵飾環', nameEn: 'Circlet of Hunting', slot: 'head',
    note: '攻擊被獵人印記、克敵機先、妖火或曳光彈標記的目標時攻擊擲骰 +1d4' },
  { id: 'hat-of-the-sharp-caster', name: '敏銳施法者之帽', nameEn: 'Hat of the Sharp Caster', slot: 'head',
    note: '法術傷害骰擲出 1 或 2 時重擲' },
  { id: 'helmet-of-grit', name: '勇氣頭盔', nameEn: 'Helmet of Grit', slot: 'head',
    saveBonus: { DEX: 1 }, note: '生命值 50% 以下時多一個附贈動作' },

  // ---- 披風 ----
  { id: 'cloak-of-the-weave', name: '魔網斗篷', nameEn: 'Cloak of the Weave', slot: 'cloak',
    spellDc: 1, spellAttack: 1, note: '可用反應施放吸收元素（每短休一次）' },
  { id: 'cloak-of-protection', name: '守護披風', nameEn: 'Cloak of Protection', slot: 'cloak',
    ac: 1, saves: 1 },
  { id: 'cloak-of-displacement', trait: { kind: 'reduce', text: '每回合開始啟動：攻擊你的敵人具劣勢，直到你受到傷害。' }, name: '移位斗篷', nameEn: 'Cloak of Displacement', slot: 'cloak',
    note: '每回合開始啟動：攻擊你的敵人具劣勢，直到你受到傷害（承受傷害面板可開關）' },
  { id: 'shade-slayer-cloak', name: '黯影殺手披風', nameEn: 'Shade-Slayer Cloak', slot: 'cloak',
    note: '躲藏時致命一擊所需點數 −1' },
  { id: 'deathstalker-mantle', name: '死亡追蹤者斗篷', nameEn: 'The Deathstalker Mantle', slot: 'cloak',
    note: '擊殺敵人時隱形 2 回合（每回合一次）' },

  // ---- 護甲 ----
  { id: 'helldusk-armour', name: '黯獄護甲', nameEn: 'Helldusk Armour', slot: 'body',
    armour: { type: 'heavy', ac: 21, anyone: true }, resist: ['火焰'], reduction: 3, immune: ['燃燒'],
    note: '可用附贈動作飛行；你豁免成功時施法者燃燒' },
  { id: 'armour-of-persistence', name: '堅毅之甲', nameEn: 'Armour of Persistence', slot: 'body',
    armour: { type: 'heavy', ac: 20, stealthDis: true }, reduction: 2, weaponResist: true, saveDie: 4,
    note: '死亡豁免 +1d4' },
  { id: 'adamantine-splint', trait: { kind: 'other', text: '以近戰攻擊命中你的攻擊者陷入手臂痠軟 3 回合（攻擊擲骰 −1）。' }, name: '精金板條甲', nameEn: 'Adamantine Splint Armour', slot: 'body',
    armour: { type: 'heavy', ac: 18, stealthDis: true }, reduction: 2, critImmune: true,
    note: '以近戰攻擊命中你的攻擊者陷入手臂痠軟 3 回合（攻擊擲骰 −1）' },
  { id: 'blackguards-plate', name: '黑暗衛士板甲', nameEn: "Blackguard's Plate", slot: 'body',
    armour: { type: 'heavy', ac: 19, stealthDis: true }, reduction: 1, saveAdv: ['WIS'] },
  { id: 'emblazoned-plate', name: '元帥紋章板甲', nameEn: 'Emblazoned Plate of the Marshal', slot: 'body',
    armour: { type: 'heavy', ac: 19, stealthDis: true }, reduction: 2, saves: 2, resist: ['火焰'],
    note: '可施放火焰護盾（每長休一次）' },
  { id: 'reapers-embrace', name: '收割者的擁抱', nameEn: "Reaper's Embrace", slot: 'body',
    armour: { type: 'heavy', ac: 19, stealthDis: true }, reduction: 2, saveDis: ['DEX'],
    note: '不會被強制移動；可施放亡者哀嚎' },
  { id: 'armour-of-agility', name: '敏捷之鎧', nameEn: 'Armour of Agility', slot: 'body',
    armour: { type: 'medium', ac: 17, fullDex: true }, saves: 2 },
  { id: 'flame-enamelled-armour', name: '火焰搪瓷護甲', nameEn: 'Flame Enamelled Armour', slot: 'body',
    armour: { type: 'medium', ac: 16, stealthDis: true }, saves: 2, resist: ['火焰'], initiative: 2,
    note: '可施放火焰護盾（溫暖）' },
  { id: 'elven-chain', name: '精靈鎖甲', nameEn: 'Elven Chain', slot: 'body',
    armour: { type: 'medium', ac: 14, anyone: true }, saveAdv: ['DEX'], initiative: 2 },
  { id: 'yuan-ti-scale-mail', name: '蛇人鱗甲', nameEn: 'Yuan-Ti Scale Mail', slot: 'body',
    armour: { type: 'medium', ac: 15, fullDex: true }, initiative: 1 },
  { id: 'nightsingers-half-plate', trait: { kind: 'reduce', text: '虔誠護盾生效時受到的所有傷害 −1，並反彈 1d4 黯蝕傷害。', cond: 'resource' }, name: '夜詠者的半身甲', nameEn: "Nightsinger's Half-Plate", slot: 'body',
    armour: { type: 'medium', ac: 17 }, saveAdv: ['CON'],
    note: '可施放虔誠護盾；護盾生效時受到的傷害 −1 並反彈 1d4 黯蝕傷害' },
  { id: 'elegant-studded-leather', name: '優雅鑲釘皮甲', nameEn: 'Elegant Studded Leather', slot: 'body',
    armour: { type: 'light', ac: 14 }, initiative: 2, note: '隱匿檢定優勢；可用反應施放護盾術（每短休一次）' },
  { id: 'armour-of-landfall', name: '陸地護甲', nameEn: 'Armour of Landfall', slot: 'body',
    armour: { type: 'light', ac: 13 }, saveAdv: ['CON'], spellDc: 1, note: '可施放植物滋長' },
  { id: 'bhaalist-armour', name: '巴爾信徒護甲', nameEn: 'Bhaalist Armour', slot: 'body',
    armour: { type: 'light', ac: 14 }, initiative: 2,
    note: '謀殺靈光：3 公尺內的敵人對穿刺傷害易傷（傷害期望面板可開關）' },
  { id: 'robe-of-the-weave', name: '魔網長袍', nameEn: 'Robe of the Weave', slot: 'body',
    ac: 2, spellDc: 1, spellAttack: 1, resist: ['心靈'], note: '對抗法術豁免成功時恢復 1d6 生命值' },
  { id: 'robe-of-supreme-defences', trait: { kind: 'save', text: 'AC +1、豁免加上施法關鍵屬性調整值。', cond: 'concentration' }, name: '極效防禦長袍', nameEn: 'Robe of Supreme Defences', slot: 'body',
    note: '保持專注時 AC +1、豁免加上施法關鍵屬性調整值（承受傷害面板可開關）' },
  { id: 'potent-robe', name: '威能長袍', nameEn: 'Potent Robe', slot: 'body',
    ac: 1, damage: [{ dice: 'CHA', cond: '戲法' }], note: '戲法傷害 + 魅力調整值；回合開始獲得魅力調整值的臨時生命值' },
  { id: 'bonespike-garb', name: '骨刺裝束', nameEn: 'Bonespike Garb', slot: 'body',
    ac: 2, note: '近戰徒手攻擊的攻擊擲骰 +2' },
  { id: 'vest-of-soul-rejuvenation', name: '癒魂馬甲', nameEn: 'Vest of Soul Rejuvenation', slot: 'body',
    ac: 2, note: '近戰徒手攻擊的攻擊擲骰 +2' },
  { id: 'moon-devotion-robe', name: '奉獻皎月長袍', nameEn: 'Moon Devotion Robe', slot: 'body',
    saves: 1, saveAdv: ['CON'], note: '可施放魔法護甲與燃火術' },

  // ---- 手套 ----
  { id: 'helldusk-gloves', name: '黯獄手套', nameEn: 'Helldusk Gloves', slot: 'hands',
    saveBonus: { STR: 1 }, attackBonus: 1, spellDc: 1,
    damage: [{ dice: '1d6', type: '火焰' }], note: '武器攻擊額外 1d6 火焰傷害；可施放火焰射線' },
  { id: 'gauntlets-of-the-warmaster', name: '戰神的鐵手套', nameEn: 'Gauntlets of the Warmaster', slot: 'hands',
    attackBonus: 1, note: '目標對抗你的戰技與武器動作的豁免具劣勢' },
  { id: 'legacy-of-the-masters', name: '大師的遺產', nameEn: 'Legacy of the Masters', slot: 'hands',
    saveBonus: { STR: 1 }, attackBonus: 2, damage: [{ dice: '2' }], note: '武器傷害 +2' },
  { id: 'bracers-of-defence', name: '防禦護腕', nameEn: 'Bracers of Defence', slot: 'hands',
    unarmoured: { ac: 2 } },
  { id: 'bhaalist-gloves', name: '巴爾信徒手套', nameEn: 'Bhaalist Gloves', slot: 'hands',
    attackBonus: 1, note: '可施放絞殺術' },
  { id: 'spellmight-gloves', name: '法威手套', nameEn: 'Spellmight Gloves', slot: 'hands',
    damage: [{ dice: '1d8', cond: '法術攻擊（攻擊擲骰 −5）' }], note: '法術攻擊可選擇攻擊擲骰 −5、傷害 +1d8' },
  { id: 'gloves-of-battlemages-power', name: '戰法師之力手套', nameEn: "Gloves of Battlemage's Power", slot: 'hands',
    saveBonus: { STR: 1 }, note: '以武器施放的法術或戲法命中時獲得奧術敏銳（法術豁免 DC 疊加）' },
  { id: 'gloves-of-the-balanced-hands', name: '平衡手套', nameEn: 'Gloves of the Balanced Hands', slot: 'hands',
    note: '副手攻擊加上屬性調整值（雙武器戰鬥）' },
  { id: 'gauntlets-hill-giant', name: '山丘巨人的力量鐵手套', nameEn: 'Gauntlets of Hill Giant Strength', slot: 'hands',
    effects: [{ ability: 'STR', set: 23 }], saveBonus: { STR: 1 } },
  { id: 'gloves-of-dexterity', name: '敏捷手套', nameEn: 'Gloves of Dexterity', slot: 'hands',
    effects: [{ ability: 'DEX', set: 18 }], attackBonus: 1 },
  { id: 'gloves-of-soul-catching', name: '靈魂捕捉手套', nameEn: 'Gloves of Soul Catching', slot: 'hands',
    effects: [{ ability: 'CON', add: 2, max: 20 }] },

  // ---- 靴子 ----
  { id: 'helldusk-boots', trait: { kind: 'save', text: '豁免失敗時可用反應改為成功（地獄閃避）。', cond: 'reaction' }, name: '黯獄之靴', nameEn: 'Helldusk Boots', slot: 'feet',
    immune: ['倒伏', '劣勢地形'], note: '豁免失敗時可用反應改為成功（地獄閃避）；不會被強制移動' },
  { id: 'boots-of-persistence', name: '堅毅之靴', nameEn: 'Boots of Persistence', slot: 'feet',
    saveBonus: { DEX: 1 }, immune: ['麻痺', '束縛', '劣勢地形'], note: '移動距離 +3 公尺' },
  { id: 'gargoyle-boots', name: '石像鬼靴', nameEn: 'Gargoyle Boots', slot: 'feet',
    saveBonus: { DEX: 2 }, note: '可施放石膚術' },
  { id: 'bonespike-boots', name: '骨刺靴', nameEn: 'Bonespike Boots', slot: 'feet',
    unarmoured: { ac: 1, saves: 1 }, note: '可施放兇蠻跳躍' },
  { id: 'boots-of-speed', name: '速度之靴', nameEn: 'Boots of Speed', slot: 'feet',
    note: '可施放碰撞鞋跟：速度加倍並獲得行動自如' },
  { id: 'disintegrating-night-walkers', name: '分崩離析的伏形夜影', nameEn: 'Disintegrating Night Walkers', slot: 'feet',
    immune: ['網縛', '捕獲'], note: '可施放迷蹤步' },
  { id: 'evasive-shoes', name: '閃避之鞋', nameEn: 'Evasive Shoes', slot: 'feet',
    ac: 1, note: '特技 +1' },

  // ---- 護身符 ----
  { id: 'amulet-of-the-devout', name: '虔誠護符', nameEn: 'Amulet of the Devout', slot: 'neck',
    spellDc: 2, note: '額外一次引導神力（每長休）' },
  { id: 'scarab-of-protection', trait: { kind: 'save', text: '對抗死靈法術或不死生物法術的豁免失敗時可用反應改為成功。', cond: 'reaction' }, name: '守護聖甲蟲', nameEn: 'Scarab of Protection', slot: 'neck',
    spellSaveAdv: true, note: '對抗死靈法術或不死生物法術的豁免失敗時可用反應改為成功' },
  { id: 'fey-semblance-amulet', name: '精類生物外觀護符', nameEn: 'Fey Semblance Amulet', slot: 'neck',
    saveAdv: ['INT', 'WIS', 'CHA'] },
  { id: 'periapt-of-wound-closure', trait: { kind: 'death', text: '倒地時自動穩定；受到的治療取最大值。' }, name: '傷口閉合護符', nameEn: 'Periapt of Wound Closure', slot: 'neck',
    note: '倒地時自動穩定；受到的治療取最大值' },
  { id: 'dauntless-amulet', name: '無畏護符', nameEn: 'Dauntless Amulet', slot: 'neck',
    saveBonus: { INT: 1 }, immune: ['恐慌'] },
  { id: 'spell-savant-amulet', name: '法術學者護符', nameEn: 'Spell Savant Amulet', slot: 'neck',
    note: '額外一個 2 環法術位（每長休）' },
  { id: 'amulet-greater-health', name: '高等生命護符', nameEn: 'Amulet of Greater Health', slot: 'neck',
    effects: [{ ability: 'CON', set: 23 }], saveAdv: ['CON'] },
  { id: 'khalids-gift', name: '卡利德的禮物', nameEn: "Khalid's Gift", slot: 'neck',
    effects: [{ ability: 'WIS', add: 1, max: 21 }] },

  // ---- 戒指 ----
  { id: 'ring-of-protection', name: '守護戒指', nameEn: 'Ring of Protection', slot: 'ring', ac: 1, saves: 1 },
  { id: 'ring-of-evasion', trait: { kind: 'save', text: '敏捷豁免失敗時可用反應改為成功。', cond: 'reaction' }, name: '閃避戒指', nameEn: 'Ring of Evasion', slot: 'ring',
    note: '敏捷豁免失敗時可用反應改為成功' },
  { id: 'ring-of-feywild-sparks', name: '精類生物荒野火花戒', nameEn: 'Ring of Feywild Sparks', slot: 'ring',
    spellDc: 1, note: '混沌之潮生效時施法必定觸發狂野魔法浪湧' },
  { id: 'ring-of-free-action', name: '自由動作戒指', nameEn: 'Ring of Free Action', slot: 'ring',
    immune: ['麻痺', '束縛', '劣勢地形'] },
  { id: 'ring-of-mind-shielding', trait: { kind: 'save', text: '對抗魅惑的豁免具優勢。' }, name: '心靈庇護之戒', nameEn: 'Ring of Mind-Shielding', slot: 'ring',
    note: '對抗魅惑的豁免具優勢' },
  { id: 'ring-of-poison-resistance', name: '抗毒戒指', nameEn: 'Ring of Poison Resistance', slot: 'ring',
    resist: ['毒素'] },
  { id: 'killers-sweetheart', name: '屠夫的甜心', nameEn: "Killer's Sweetheart", slot: 'ring',
    note: '擊殺生物後下一次攻擊必定致命一擊（每長休一次）' },
  { id: 'risky-ring', name: '風險戒指', nameEn: 'Risky Ring', slot: 'ring',
    saveDis: ALL6, note: '攻擊擲骰具優勢' },
  { id: 'band-of-the-mystic-scoundrel', name: '神秘無賴頭箍', nameEn: 'Band of the Mystic Scoundrel', slot: 'ring',
    note: '武器命中後可用附贈動作施放幻術或惑控法術' },

  // ---- 副手（盾牌） ----
  { id: 'viconias-walking-fortress', name: '維康妮亞的行走堡壘', nameEn: "Viconia's Walking Fortress", slot: 'offhand',
    shieldAc: 3, spellSaveAdv: true, spellAttackDis: true, note: '盾牌反擊；可施放反射外殼與守護之鏈' },
  { id: 'shield-of-devotion', name: '奉獻之盾', nameEn: 'Shield of Devotion', slot: 'offhand',
    shieldAc: 2, note: '額外一個 1 環法術位；可施放支援術（3 環）' },
  { id: 'sentinel-shield', name: '哨兵盾牌', nameEn: 'Sentinel Shield', slot: 'offhand',
    shieldAc: 2, initiative: 3, note: '察覺檢定優勢' },

  // ---- 主手 ----
  { id: 'nyrulna', name: '尼魯納', nameEn: 'Nyrulna', slot: 'weapon', weapon: { base: 'trident', bonus: 3 },
    note: '投擲後回到手中並爆炸；移動距離 +3 公尺、跌落傷害免疫' },
  { id: 'baldurans-giantslayer', name: '柏德安的巨人殺手', nameEn: "Balduran's Giantslayer", slot: 'weapon',
    weapon: { base: 'greatsword', bonus: 3 }, note: '力量調整值的傷害加倍；對大型以上生物攻擊具優勢；可施放巨人形態' },
  { id: 'silver-sword-astral', name: '星界銀劍', nameEn: 'Silver Sword of the Astral Plane', slot: 'weapon',
    weapon: { base: 'greatsword', bonus: 3 }, damage: [{ dice: '1d6', type: '心靈', cond: '吉斯洋基人' }],
    note: '吉斯洋基人：近戰額外 1d6 心靈傷害、智力／感知／魅力豁免優勢、心靈抗性、不會被魅惑' },
  { id: 'markoheshkir', name: '瑪科赫什基', nameEn: 'Markoheshkir', slot: 'weapon',
    weapon: { base: 'quarterstaff', bonus: 2 }, spellDc: 1, spellAttack: 1, note: '可施放克雷斯卡的恩惠強化元素法術；施法後下一個法術不耗法術位' },
  { id: 'duellists-prerogative', name: '決鬥者的特權', nameEn: "Duellist's Prerogative", slot: 'weapon',
    weapon: { base: 'rapier', bonus: 3 }, critRange: 1,
    note: '副手空著時 19 即致命一擊、每回合多一個反應；命中時可用反應追加擅長加值的黯蝕傷害' },
  { id: 'crimson-mischief', name: '猩紅詭計', nameEn: 'Crimson Mischief', slot: 'weapon',
    weapon: { base: 'shortsword', bonus: 2 },
    damage: [{ dice: '1d4', type: '穿刺', cond: '目標生命值 50% 以下' }, { dice: '7', type: '穿刺', cond: '具優勢的攻擊' }],
    note: '副手持用時加上屬性調整值' },
  { id: 'bloodthirst', name: '嗜血', nameEn: 'Bloodthirst', slot: 'weapon',
    weapon: { base: 'dagger', bonus: 2 }, critRange: 1, note: '可施放克敵機先' },
  { id: 'devotees-mace', name: '信徒硬頭錘', nameEn: "Devotee's Mace", slot: 'weapon',
    weapon: { base: 'mace', bonus: 3 }, note: '可施放治療薰香靈光' },
  { id: 'the-clover', name: '苜蓿', nameEn: 'The Clover', slot: 'weapon',
    weapon: { base: 'scimitar', bonus: 2 }, critRange: 1,
    note: '近戰傷害骰 1、2 重擲；命中使目標穿刺易傷；副手持用時 AC +1' },
  { id: 'selunes-spear-of-night', name: '塞倫涅的暗夜短矛', nameEn: "Selûne's Spear of Night", slot: 'weapon',
    weapon: { base: 'spear', bonus: 3 }, saveAdv: ['WIS'], note: '可施放月華之光；黑暗視覺 12 公尺' },
  { id: 'belm', name: '貝爾姆', nameEn: 'Belm', slot: 'weapon',
    weapon: { base: 'scimitar', bonus: 2 }, note: '附贈動作額外攻擊一次' },
  { id: 'dancing-breeze', name: '蹁躚清風', nameEn: 'The Dancing Breeze', slot: 'weapon',
    weapon: { base: 'glaive', bonus: 2 }, note: '具靈巧屬性' },
  { id: 'sword-of-chaos', name: '混沌之劍', nameEn: 'Sword of Chaos', slot: 'weapon',
    weapon: { base: 'greatsword', bonus: 2 }, note: '命中時恢復 1d6 生命值' },
  { id: 'sword-of-life-stealing', name: '偷生之劍', nameEn: 'Sword of Life Stealing', slot: 'weapon',
    weapon: { base: 'shortsword', bonus: 2 }, damage: [{ dice: '10', type: '黯蝕', cond: '致命一擊' }],
    note: '致命一擊時額外 10 點黯蝕傷害並獲得 10 點臨時生命值' },
  { id: 'vicious-shortsword', name: '惡毒短劍', nameEn: 'Vicious Shortsword', slot: 'weapon',
    weapon: { base: 'shortsword', bonus: 2 }, damage: [{ dice: '7', cond: '致命一擊' }], note: '致命一擊時額外 7 點傷害' },
  { id: 'foebreaker', name: '破敵者', nameEn: 'Foebreaker', slot: 'weapon',
    weapon: { base: 'maul', bonus: 2 }, note: '無視鈍擊抗性；攻擊未命中時可造成傷害（韌性）' },
  { id: 'halberd-of-vigilance', name: '警覺長戟', nameEn: 'Halberd of Vigilance', slot: 'weapon',
    weapon: { base: 'halberd', bonus: 2 }, initiative: 1, note: '反應攻擊具優勢；察覺檢定優勢' },
  { id: 'staff-cherished-necromancy', name: '死靈珍愛法杖', nameEn: 'Staff of Cherished Necromancy', slot: 'weapon',
    weapon: { base: 'quarterstaff', bonus: 2 }, note: '目標對抗你死靈法術的豁免具劣勢' },
  { id: 'infernal-rapier', name: '地獄刺劍', nameEn: 'Infernal Rapier', slot: 'weapon',
    weapon: { base: 'rapier', bonus: 2 }, spellDc: 1, note: '攻擊擲骰改用施法關鍵屬性；可施放界域誓盟：魔裔' },
  { id: 'pelorsun-blade', name: '培羅的陽光之刃', nameEn: 'Pelorsun Blade', slot: 'weapon',
    weapon: { base: 'rapier', bonus: 1 }, note: '攻擊不死生物具優勢' },
  { id: 'club-hill-giant', name: '山丘巨人力量短棒', nameEn: 'Club of Hill Giant Strength', slot: 'weapon',
    effects: [{ ability: 'STR', set: 19 }], weapon: { base: 'club', bonus: 0 } },
  { id: 'handmaidens-mace', name: '侍女硬頭錘', nameEn: "Handmaiden's Mace", slot: 'weapon',
    effects: [{ ability: 'STR', set: 18 }], weapon: { base: 'mace', bonus: 2 } },
  { id: 'harmonium-halberd', name: '風琴長戟', nameEn: 'Harmonium Halberd', slot: 'weapon',
    effects: [{ ability: 'STR', add: 2, max: 23 }, { ability: 'INT', add: -1 }, { ability: 'WIS', add: -1 }],
    weapon: { base: 'halberd', bonus: 1 } },
  { id: 'duke-ravengard-longsword', name: '雷文伽德公爵的長劍', nameEn: "Duke Ravengard's Longsword", slot: 'weapon',
    effects: [{ ability: 'CHA', add: 2 }], weapon: { base: 'longsword', bonus: 1 } },

  // ---- 遠程武器 ----
  { id: 'gontr-mael', name: '鍛神旋渦', nameEn: 'Gontr Mael', slot: 'ranged',
    weapon: { base: 'longbow', bonus: 3 }, note: '命中時目標敏捷豁免（DC 15）失敗則被曳光彈標記；可施放加速術' },
  { id: 'the-dead-shot', name: '致命一擊', nameEn: 'The Dead Shot', slot: 'ranged',
    weapon: { base: 'longbow', bonus: 2 }, critRange: 1, note: '沒有劣勢時遠程攻擊再加一次擅長加值' },
  { id: 'titanstring-bow', name: '泰坦弦弓', nameEn: 'Titanstring Bow', slot: 'ranged',
    weapon: { base: 'longbow', bonus: 1 }, damage: [{ dice: 'STR' }], note: '遠程武器傷害 + 力量調整值（至少 1）' },
  { id: 'hellfire-engine-crossbow', name: '地獄火引擎弩', nameEn: 'Hellfire Engine Crossbow', slot: 'ranged',
    weapon: { base: 'heavy-crossbow', bonus: 2 }, note: '可施放閃電箭' },
  { id: 'harold', name: '哈羅德', nameEn: 'Harold', slot: 'ranged',
    weapon: { base: 'heavy-crossbow', bonus: 1 }, note: '命中時目標魅力豁免（DC 13）失敗則受災禍術影響' },
  { id: 'bow-of-the-banshee', name: '女妖之弓', nameEn: 'Bow of the Banshee', slot: 'ranged',
    weapon: { base: 'shortbow', bonus: 1 }, damage: [{ dice: '1d4', cond: '目標恐慌' }],
    note: '對恐慌的目標攻擊與傷害 +1d4' },

  // ---- 靈藥（不是裝備欄位，但同樣影響屬性） ----
  { id: 'elixir-hill-giant', name: '山丘巨人力量靈藥', nameEn: 'Elixir of Hill Giant Strength', slot: 'elixir',
    effects: [{ ability: 'STR', set: 21 }], note: '持續到長休' },
  { id: 'elixir-cloud-giant', name: '雲巨人力量靈藥', nameEn: 'Elixir of Cloud Giant Strength', slot: 'elixir',
    effects: [{ ability: 'STR', set: 27 }], note: '持續到長休' },
];

/** 手選清單在前；其餘稀有以上的遊戲物品由 itemsGame.ts 自動產生 */
export const ITEMS: ItemDef[] = [
  ...HAND_ITEMS.map((i) => ({ ...i, rarity: i.rarity ?? HAND_RARITY[i.nameEn.toLowerCase()] })),
  ...GAME_ITEMS,
];

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** 失落之鏡（莎爾試煉）：永久 +2 選定屬性，上限 24 */
export const MIRROR_OF_LOSS = { name: '失落之鏡', add: 2, max: 24 };

const ABILITY_CN: Record<AbilityKey, string> = { STR: '力量', DEX: '敏捷', CON: '體質', INT: '智力', WIS: '感知', CHA: '魅力' };
const ARMOUR_CN: Record<ArmourType, string> = { light: '輕甲', medium: '中甲', heavy: '重甲' };
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);
const abilityList = (abs: AbilityKey[]) => (abs.length === 6 ? '全部' : abs.map((a) => ABILITY_CN[a]).join('／'));

/** 物品效果的簡短說明 */
export function itemEffectText(item: ItemDef, withNote = true): string {
  const parts: string[] = [];
  if (item.armour) {
    const a = item.armour;
    parts.push(
      `${ARMOUR_CN[a.type]} AC ${a.ac}${a.type === 'light' || a.fullDex ? ' + 敏捷' : a.type === 'medium' ? ' + 敏捷（上限 2）' : ''}` +
        (a.anyone ? '，無須擅長' : ''),
    );
  }
  if (item.shieldAc) parts.push(`盾牌 AC ${item.shieldAc}`);
  if (item.weapon?.bonus) parts.push(`+${item.weapon.bonus} 武器`);
  for (const e of item.effects ?? []) {
    parts.push(
      e.set !== undefined
        ? `${ABILITY_CN[e.ability]}變為 ${e.set}`
        : `${ABILITY_CN[e.ability]} ${signed(e.add!)}${e.max !== undefined ? `（上限 ${e.max}）` : ''}`,
    );
  }
  if (item.ac) parts.push(`AC ${signed(item.ac)}`);
  if (item.unarmoured) {
    const u = item.unarmoured;
    parts.push(`不著甲不持盾時 ${[u.ac ? `AC +${u.ac}` : '', u.saves ? `豁免 +${u.saves}` : ''].filter(Boolean).join('、')}`);
  }
  if (item.saves) parts.push(`豁免 ${signed(item.saves)}`);
  for (const [a, n] of Object.entries(item.saveBonus ?? {})) parts.push(`${ABILITY_CN[a as AbilityKey]}豁免 ${signed(n!)}`);
  if (item.saveDie) parts.push(`豁免 +1d${item.saveDie}`);
  if (item.spellSaves) parts.push(`對抗法術豁免 +${item.spellSaves}`);
  if (item.saveAdv) parts.push(`${abilityList(item.saveAdv)}豁免優勢`);
  if (item.spellSaveAdv) parts.push('對抗法術豁免優勢');
  if (item.saveDis) parts.push(`${abilityList(item.saveDis)}豁免劣勢`);
  if (item.resist) parts.push(`${item.resist.join('、')}抗性`);
  if (item.weaponResist) parts.push('武器攻擊的物理傷害抗性');
  if (item.reduction) parts.push(`受到的傷害 −${item.reduction}`);
  if (item.critImmune) parts.push('不會被致命一擊');
  if (item.spellAttackDis) parts.push('對你的法術攻擊具劣勢');
  if (item.attackBonus) parts.push(`攻擊擲骰 +${item.attackBonus}`);
  if (item.spellAttack) parts.push(`法術攻擊 +${item.spellAttack}`);
  if (item.spellDc) parts.push(`法術豁免 DC +${item.spellDc}`);
  if (item.initiative) parts.push(`先攻 +${item.initiative}`);
  if (item.critRange) parts.push(`${20 - item.critRange} 即致命一擊`);
  if (item.immune) parts.push(`免疫${item.immune.join('、')}`);
  if (withNote && item.note) parts.push(item.note);
  return parts.join('，');
}
