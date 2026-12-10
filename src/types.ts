// 遊戲資料的核心型別定義

export type AbilityKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export const ABILITY_NAMES: Record<AbilityKey, string> = {
  STR: '力量',
  DEX: '敏捷',
  CON: '體質',
  INT: '智力',
  WIS: '感知',
  CHA: '魅力',
};

/** 職業或子職業在某一等級獲得的特性 */
export interface Feature {
  level: number;
  name: string;
  nameEn: string;
  desc: string;
}

export interface Subclass {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
}

/**
 * 施法者類型，決定法術位成長表：
 * full = 全施法者（法師、牧師…）
 * half = 半施法者（聖騎士、遊俠）
 * pact = 魔契施法（魔導士）
 * third = 三分之一施法者（奧法騎士、詭術師）
 * none = 不施法
 */
export type CasterType = 'full' | 'half' | 'pact' | 'third' | 'none';

export interface ClassDef {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  hitDie: number;
  primaryAbilities: AbilityKey[];
  savingThrows: AbilityKey[];
  armor: string[];
  weapons: string[];
  /** 可從哪些技能中選幾個擅長（技能 id） */
  skillChoices: { count: number; from: string[] };
  spellcastingAbility?: AbilityKey;
  casterType: CasterType;
  /** 幾級選子職業 */
  subclassLevel: number;
  /** 子職業的稱呼，如「範型」「學院」「結社」 */
  subclassTitle: string;
  subclasses: Subclass[];
  /** 本體職業的逐級特性（不含子職業特性） */
  features: Feature[];
}

export interface Subrace {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  traits: string[];
}

export interface RaceDef {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  /** 移動速度（公尺） */
  speed: number;
  size: '小型' | '中型';
  traits: string[];
  subraces: Subrace[];
}

export type SpellSchool = '防護' | '咒法' | '預言' | '惑控' | '塑能' | '幻術' | '死靈' | '變化';

export type SpellAction = 'action' | 'bonus' | 'reaction';

/**
 * 攻擊判定方式：
 * melee / ranged = 法術攻擊擲骰；save = 目標豁免檢定；auto = 自動命中；none = 無攻擊判定
 */
export type SpellAttack = 'melee' | 'ranged' | 'save' | 'auto' | 'none';

export interface SpellDamage {
  /** 傷害骰，如 "8d6"、"3d4+3"；多道射線類記錄單發傷害，於 desc 說明 */
  dice: string;
  type: string;
  /** 每升一環額外增加的傷害骰（戲法不升環，改為 5／10 級角色等級時 +1 骰） */
  upcastDice?: string;
  /** 每升幾環才加一次 upcastDice（靈體武器：每 2 環 +1d8），預設 1 */
  upcastEvery?: number;
  /** 混合類型時每種類型都加 upcastDice（焰擊術：火焰、光耀各 +1d6），預設只加第一種 */
  upcastAll?: boolean;
}

export interface SpellDef {
  id: string;
  name: string;
  nameEn: string;
  /** 0 = 戲法 */
  level: number;
  school: SpellSchool;
  action: SpellAction;
  concentration: boolean;
  attack: SpellAttack;
  save?: AbilityKey;
  /** 豁免檢定成功仍受半傷 */
  halfOnSave?: boolean;
  damage?: SpellDamage;
  /** 可習得此法術的職業 id（不含子職業額外法術） */
  classes: string[];
  desc: string;
  /** 武僧元素修行：消耗的氣點（有此欄位代表不是真正的法術） */
  kiCost?: number;
  /** 非法術能力的標籤（如龍裔「吐息」），顯示在環數的位置 */
  tag?: string;
  /** 分開攻擊的道數（如灼熱射線式的多道射線） */
  rays?: number;
  /** 命中與否都會觸發的豁免檢定傷害（豁免檢定成功則無傷；half = 成功減半） */
  bonusSave?: { dice: string; type: string; save: AbilityKey; half?: boolean; upcastDice?: string };
  /** 攻擊未命中仍造成一半傷害（梅爾夫強酸箭） */
  missHalf?: boolean;
  /** 命中後下回合再造成的傷害（同類型，隨升環每環 +upcastDice） */
  hitDot?: string;
  /** 傷害 + 施法關鍵屬性調整值（遊戲 SpellCastingAbilityModifier：靈體武器） */
  addCastingMod?: boolean;
  /** 召喚武器的法術（幽影之刃）：以武器攻擊計算，DPR 在武器模式 */
  weaponSpell?: boolean;
  /**
   * 傷害含武器傷害的法術（遊戲 DealDamage(MainRangedWeapon／MainMeleeWeapon)）：
   * attack = 另外擲武器攻擊，命中造成武器傷害（荊雹術）；save = 武器傷害併入豁免傷害、成功減半（召喚箭雨）；
   * hitSave = 武器攻擊命中後目標才進行豁免（誘捕攻擊），法術傷害乘上命中率
   */
  weaponDamage?: 'attack' | 'save' | 'hitSave';
  /** 需要遠程武器 */
  weaponRanged?: boolean;
  /** 武僧 9 級「精通元素施法」後的傷害骰／道數 */
  improved?: { dice?: string; rays?: number };
}

export interface SkillDef {
  id: string;
  name: string;
  nameEn: string;
  ability: AbilityKey;
  desc: string;
}

export interface BackgroundDef {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  /** 給予擅長的技能 id */
  skills: string[];
}

/** 1~12 級對應的擅長加值 */
export function proficiencyBonus(level: number): number {
  return 2 + Math.floor((level - 1) / 4);
}
