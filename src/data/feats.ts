import type { AbilityKey } from '../types';

export interface FeatDef {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  /** true = 需要額外選擇兩個 +1（或同屬性 +2） */
  isAsi?: boolean;
  /** 半屬性專長：+1 的屬性（只有一個＝固定；多個＝玩家從中選一，上限 20） */
  halfAsi?: AbilityKey[];
  /** 選定的屬性同時獲得豁免檢定擅長（堅如磐石） */
  saveProficiency?: boolean;
}

const ALL_ABILITIES: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

/** 半屬性專長（bg3.wiki Feats 頁） */
const HALF_ASI: Record<string, Pick<FeatDef, 'halfAsi' | 'saveProficiency'>> = {
  actor: { halfAsi: ['CHA'] },
  athlete: { halfAsi: ['STR', 'DEX'] },
  durable: { halfAsi: ['CON'] },
  'heavily-armoured': { halfAsi: ['STR'] },
  'heavy-armour-master': { halfAsi: ['STR'] },
  'lightly-armoured': { halfAsi: ['STR', 'DEX'] },
  'moderately-armoured': { halfAsi: ['STR', 'DEX'] },
  performer: { halfAsi: ['CHA'] },
  resilient: { halfAsi: ALL_ABILITIES, saveProficiency: true },
  'tavern-brawler': { halfAsi: ['STR', 'CON'] },
  'weapon-master': { halfAsi: ['STR', 'DEX'] },
};

const FEAT_LIST: FeatDef[] = [
  { id: 'ability-improvement', name: '屬性提升', nameEn: 'Ability Improvement', isAsi: true, desc: '將一項屬性 +2，或兩項屬性各 +1（上限 20）。' },
  { id: 'actor', name: '演員', nameEn: 'Actor', desc: '魅力 +1；欺瞞與表演檢定擅長加值加倍。' },
  { id: 'alert', name: '警覺', nameEn: 'Alert', desc: '先攻 +5，且不會被偷襲。' },
  { id: 'athlete', name: '運動員', nameEn: 'Athlete', desc: '力量或敏捷 +1；起身只消耗少量移動力，跳躍距離增加。' },
  { id: 'charger', name: '衝鋒', nameEn: 'Charger', desc: '獲得衝鋒攻擊：衝刺後以附贈行動攻擊或推撞。' },
  { id: 'crossbow-expert', name: '強弩專家', nameEn: 'Crossbow Expert', desc: '近身使用弩不再具有劣勢；手弩攻擊造成的瞄準狀態延長。' },
  { id: 'defensive-duellist', name: '防禦式決鬥', nameEn: 'Defensive Duellist', desc: '持靈巧武器時，可用反應使 AC 增加擅長加值，抵擋一次近戰攻擊。' },
  { id: 'dual-wielder', name: '雙持客', nameEn: 'Dual Wielder', desc: '雙持武器時 AC +1，且可雙持非輕型武器。' },
  { id: 'dungeon-delver', name: '地城探索者', nameEn: 'Dungeon Delver', desc: '對陷阱的豁免檢定與察覺具優勢，搜尋隱藏物更敏銳。' },
  { id: 'durable', name: '歷久彌堅', nameEn: 'Durable', desc: '體質 +1；每次短休都回滿生命值。' },
  { id: 'elemental-adept', name: '元素導師', nameEn: 'Elemental Adept', desc: '選擇一種元素：該元素法術無視抗性，傷害骰擲出 1 時視為 2。' },
  { id: 'great-weapon-master', name: '巨武器大師', nameEn: 'Great Weapon Master', desc: '重型武器攻擊可承受 −5 命中換取 +10 傷害；擊殺或致命一擊後可用附贈行動再攻擊。' },
  { id: 'heavily-armoured', name: '重甲運用', nameEn: 'Heavily Armoured', desc: '力量 +1；獲得重甲擅長。' },
  { id: 'heavy-armour-master', name: '重甲大師', nameEn: 'Heavy Armour Master', desc: '力量 +1；著重甲時受到的非魔法鈍擊、穿刺、揮砍傷害 −3。' },
  { id: 'lightly-armoured', name: '輕甲運用', nameEn: 'Lightly Armoured', desc: '力量或敏捷 +1；獲得輕甲擅長。' },
  { id: 'lucky', name: '幸運', nameEn: 'Lucky', desc: '獲得 3 點幸運點：可重擲攻擊、檢定、豁免檢定，或使敵人重擲攻擊。' },
  { id: 'mage-slayer', name: '法師殺手', nameEn: 'Mage Slayer', desc: '被你攻擊的施法者專注豁免檢定具劣勢；鄰近敵人施法時可用反應攻擊。' },
  { id: 'magic-initiate-bard', name: '魔法學徒：吟遊詩人', nameEn: 'Magic Initiate: Bard', desc: '習得兩個吟遊詩人戲法與一個 1 環法術（每長休一次）。' },
  { id: 'magic-initiate-cleric', name: '魔法學徒：牧師', nameEn: 'Magic Initiate: Cleric', desc: '習得兩個牧師戲法與一個 1 環法術（每長休一次）。' },
  { id: 'magic-initiate-druid', name: '魔法學徒：德魯伊', nameEn: 'Magic Initiate: Druid', desc: '習得兩個德魯伊戲法與一個 1 環法術（每長休一次）。' },
  { id: 'magic-initiate-sorcerer', name: '魔法學徒：術士', nameEn: 'Magic Initiate: Sorcerer', desc: '習得兩個術士戲法與一個 1 環法術（每長休一次）。' },
  { id: 'magic-initiate-warlock', name: '魔法學徒：魔導士', nameEn: 'Magic Initiate: Warlock', desc: '習得兩個魔導士戲法與一個 1 環法術（每長休一次）。' },
  { id: 'magic-initiate-wizard', name: '魔法學徒：法師', nameEn: 'Magic Initiate: Wizard', desc: '習得兩個法師戲法與一個 1 環法術（每長休一次）。' },
  { id: 'martial-adept', name: '戰技專家', nameEn: 'Martial Adept', desc: '習得兩個戰鬥大師戰技，並獲得一顆 d6 卓越骰子。' },
  { id: 'medium-armour-master', name: '中甲大師', nameEn: 'Medium Armour Master', desc: '著中甲時隱匿不受影響，AC 的敏捷加值上限提高至 +3。' },
  { id: 'mobile', name: '靈活移動', nameEn: 'Mobile', desc: '移動速度 +3 公尺；衝刺時無視困難地形，近戰攻擊後不會引發藉機攻擊。' },
  { id: 'moderately-armoured', name: '中甲運用', nameEn: 'Moderately Armoured', desc: '力量或敏捷 +1；獲得中甲與盾牌擅長。' },
  { id: 'performer', name: '表演者', nameEn: 'Performer', desc: '魅力 +1；獲得樂器擅長。' },
  { id: 'polearm-master', name: '長柄武器大師', nameEn: 'Polearm Master', desc: '使用長柄武器攻擊後，可用附贈行動以柄端再攻擊（1d4）；敵人進入攻擊範圍時可藉機攻擊。' },
  { id: 'resilient', name: '堅如磐石', nameEn: 'Resilient', desc: '選擇一項屬性 +1，並獲得該屬性的豁免檢定擅長。' },
  { id: 'ritual-caster', name: '儀式施法者', nameEn: 'Ritual Caster', desc: '習得兩個儀式法術（如獲得魔寵、動物交談）。' },
  { id: 'savage-attacker', name: '兇蠻打手', nameEn: 'Savage Attacker', desc: '武器傷害骰擲兩次取較高值。' },
  { id: 'sentinel', name: '哨兵', nameEn: 'Sentinel', desc: '藉機攻擊命中使目標速度歸零；隊友被攻擊時可用反應反擊。' },
  { id: 'sharpshooter', name: '神射手', nameEn: 'Sharpshooter', desc: '遠端攻擊可承受 −5 命中換取 +10 傷害；高處射擊無懲罰。' },
  { id: 'shield-master', name: '盾牌大師', nameEn: 'Shield Master', desc: '持盾時敏捷豁免檢定 +2；豁免檢定成功的範圍法術傷害減為 0。' },
  { id: 'skilled', name: '熟習', nameEn: 'Skilled', desc: '獲得三項任選技能的擅長。' },
  { id: 'spell-sniper', name: '法術狙擊', nameEn: 'Spell Sniper', desc: '習得一個攻擊型戲法，法術攻擊的致命一擊門檻 −1。' },
  { id: 'tavern-brawler', name: '酒館毆鬥者', nameEn: 'Tavern Brawler', desc: '力量或體質 +1；徒手與即席武器攻擊時，力量調整值對命中與傷害計算兩次。' },
  { id: 'tough', name: '健壯', nameEn: 'Tough', desc: '每級額外 +2 生命值。' },
  { id: 'war-caster', name: '戰地施法者', nameEn: 'War Caster', desc: '專注豁免檢定具優勢；可用反應以法術進行藉機攻擊。' },
  { id: 'weapon-master', name: '武器大師', nameEn: 'Weapon Master', desc: '力量或敏捷 +1；獲得四種任選武器的擅長。' },
];

export const FEATS: FeatDef[] = FEAT_LIST.map((f) => ({ ...f, ...HALF_ASI[f.id] }));

export const FEAT_MAP: Record<string, FeatDef> = Object.fromEntries(
  FEATS.map((f) => [f.id, f]),
);

/** 半屬性專長實際 +1 的屬性：固定的直接回傳，可選的要玩家選過才算 */
export function halfAsiAbility(featId: string | undefined, chosen?: AbilityKey): AbilityKey | undefined {
  const opts = featId ? FEAT_MAP[featId]?.halfAsi : undefined;
  if (!opts) return undefined;
  if (opts.length === 1) return opts[0];
  return chosen && opts.includes(chosen) ? chosen : undefined;
}
