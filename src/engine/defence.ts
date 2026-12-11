// 防禦數值：豁免檢定、抗性、傷害減免、狀態免疫、臨時生命值與倒地保護。
// 效果與數值取自遊戲 Passive／Status 資料（Progressions 的 PassivesAdded 與 Boosts），名稱用官方繁中。
import type { AbilityKey } from '../types';
import { resolveGear } from './gear';
import { DRACONIC_ANCESTRIES } from '../data/subclassSpells';
import type { Equipment } from '../store/build';

export const DAMAGE_TYPES = [
  '揮砍', '穿刺', '鈍擊', '強酸', '寒冷', '火焰', '力場', '閃電', '黯蝕', '毒素', '心靈', '光耀', '雷鳴',
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];
export const PHYSICAL: DamageType[] = ['揮砍', '穿刺', '鈍擊'];

/** 生效條件：沒有 = 常駐 */
export type DefenceCond = 'rage' | 'reaction' | 'choice' | 'aura' | 'resource' | 'spell' | 'concentration';
export const COND_NAMES: Record<DefenceCond, string> = {
  rage: '狂暴時',
  reaction: '消耗反應',
  choice: '需選擇',
  aura: '開啟靈光時',
  resource: '消耗資源',
  spell: '對抗法術時',
  concentration: '保持專注時',
};

export interface SaveInfo {
  ability: AbilityKey;
  bonus: number;
  proficient: boolean;
  /** 加值組成，例如「感知 +2、擅長 +4、守護靈光 +3」 */
  breakdown: string;
  /** 這項豁免常駐優勢的來源 */
  advantage: string[];
  /** 有條件的優勢（狂暴時、對抗法術時等） */
  condAdvantage: { source: string; cond: DefenceCond }[];
  /** 這項豁免常駐劣勢的來源（風險戒指等） */
  disadvantage: string[];
  /** 對抗法術時另加的加值（黯獄頭盔等） */
  spellBonus: number;
  /** 另加 1dN（堅毅之甲 1d4），0 = 沒有 */
  die: number;
}

export interface ResistanceEntry {
  types: DamageType[];
  immune?: boolean;
  source: string;
  cond?: DefenceCond;
  /** 補充說明（如「法術傷害」「非魔法攻擊」） */
  note?: string;
}

export type TraitKind = 'save' | 'reduce' | 'status' | 'temphp' | 'death' | 'other';
export interface DefenceTrait {
  kind: TraitKind;
  name: string;
  text: string;
  cond?: DefenceCond;
}

export interface DefenceInfo {
  saves: SaveInfo[];
  resistances: ResistanceEntry[];
  traits: DefenceTrait[];
  /** 常駐的抗性／免疫，依傷害類型彙整（承傷計算用） */
  resistMap: Partial<Record<DamageType, 'resist' | 'immune'>>;
  /** 承傷計算用的數值 */
  combat: {
    /** 非魔法物理傷害固定減免（重甲大師且穿重甲） */
    flatReduction: number;
    evasion: boolean;
    /** 撥擋飛彈平均減免（武僧 3 級起） */
    deflectAvg?: number;
    /** 劍歌的 AC 加值 */
    bladesongAc?: number;
    /** 雙持客：雙持兩把近戰武器時 AC +1（遊戲 DualWielder_BonusAC） */
    dualWielder: boolean;
    rage: boolean;
    /** 荒蠻之心但還沒選野獸之心（承傷面板讓使用者自己開蠻熊之心） */
    wildheart: boolean;
    /** 野獸之心選了蠻熊之心：狂暴時心靈以外全抗 */
    bearHeart: boolean;
    /** 多重攻擊防禦（獵人防禦戰術） */
    multiattackDefence: boolean;
    uncannyDodge: boolean;
    defensiveDuellist: boolean;
    wardingFlare: boolean;
    /** 盾牌大師格擋（需持盾） */
    shieldBlock: boolean;
    /** 物品的全傷害固定減免（魔法板甲、黯獄護甲…） */
    itemReduction: number;
    /** 武器攻擊的物理傷害抗性（劍刃防護） */
    weaponResist: boolean;
    /** 不會被致命一擊 */
    critImmune: boolean;
    /** 對你的法術攻擊具劣勢 */
    spellAttackDis: boolean;
    /** 移位斗篷 */
    displacement: boolean;
    /** 極效防禦長袍：保持專注時豁免加上的施法關鍵屬性調整值（undefined = 沒裝備） */
    arcanicDefence?: number;
  };
}

export interface DefenceInput {
  classLevels: { classId: string; level: number; subclassId?: string }[];
  raceId?: string;
  subraceId?: string;
  featIds: string[];
  invocations: string[];
  mods: Record<AbilityKey, number>;
  abilities: Record<AbilityKey, number>;
  profBonus: number;
  savingThrows: AbilityKey[];
  equipment: Equipment;
  subclassChoices: Record<string, string[]>;
  /** 職業被動選擇（classPassives 的 id） */
  passives?: string[];
  /** 施法關鍵屬性調整值（多個施法職業取最高） */
  castingMod?: number;
}

const ORDER: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const NAMES: Record<AbilityKey, string> = { STR: '力量', DEX: '敏捷', CON: '體質', INT: '智力', WIS: '感知', CHA: '魅力' };

const DRAGONBORN_RESIST: Record<string, DamageType> = {
  'black-dragonborn': '強酸', 'copper-dragonborn': '強酸',
  'blue-dragonborn': '閃電', 'bronze-dragonborn': '閃電',
  'brass-dragonborn': '火焰', 'gold-dragonborn': '火焰', 'red-dragonborn': '火焰',
  'green-dragonborn': '毒素',
  'silver-dragonborn': '寒冷', 'white-dragonborn': '寒冷',
};

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function deriveDefence(input: DefenceInput): DefenceInfo {
  const { classLevels, raceId, subraceId, featIds, mods, profBonus, equipment: eq } = input;
  const passives = input.passives ?? [];
  const lv = (id: string) => classLevels.find((c) => c.classId === id)?.level ?? 0;
  const sub = (id: string, subId: string, min = 1) =>
    classLevels.some((c) => c.classId === id && c.subclassId === subId && c.level >= min);
  const feat = (id: string) => featIds.includes(id);
  const gear = resolveGear(eq);
  const shield = gear.shieldAc > 0;
  const armour = gear.armour;

  const resistances: ResistanceEntry[] = [];
  const traits: DefenceTrait[] = [];
  const adv: Partial<Record<AbilityKey, string[]>> = {};
  const condAdv: Partial<Record<AbilityKey, { source: string; cond: DefenceCond }[]>> = {};
  const addAdv = (abs: AbilityKey[], source: string) => abs.forEach((a) => (adv[a] ??= []).push(source));
  const addCondAdv = (abs: AbilityKey[], source: string, cond: DefenceCond) =>
    abs.forEach((a) => (condAdv[a] ??= []).push({ source, cond }));

  // ---- 種族 ----
  const dwarf = raceId === 'dwarf';
  const gnome = raceId === 'gnome';
  const halfling = raceId === 'halfling';
  const fey = raceId === 'elf' || raceId === 'half-elf' || raceId === 'drow';
  if (raceId === 'tiefling') resistances.push({ types: ['火焰'], source: '炎獄抗力' });
  if (subraceId && DRAGONBORN_RESIST[subraceId]) {
    resistances.push({ types: [DRAGONBORN_RESIST[subraceId]], source: '龍族血統' });
  }
  if (dwarf) {
    resistances.push({ types: ['毒素'], source: '矮人體魄' });
    traits.push({ kind: 'save', name: '矮人體魄', text: '對中毒的豁免檢定具優勢。' });
  }
  if (subraceId === 'strongheart-halfling') {
    resistances.push({ types: ['毒素'], source: '壯心體魄' });
    traits.push({ kind: 'save', name: '壯心體魄', text: '對中毒的豁免檢定具優勢。' });
  }
  if (subraceId === 'duergar') {
    traits.push({ kind: 'save', name: '灰矮人堅韌', text: '對幻術、魅惑與麻痺的豁免檢定具優勢。' });
  }
  if (gnome) addAdv(['INT', 'WIS', 'CHA'], '地侏狡黠');
  if (halfling) {
    traits.push({ kind: 'save', name: '勇敢', text: '對恐慌的豁免檢定具優勢。' });
    traits.push({ kind: 'save', name: '半身人幸運', text: '攻擊擲骰、屬性檢定或豁免檢定擲出 1 時重擲。' });
  }
  if (fey) {
    traits.push({ kind: 'status', name: '精類生物血統', text: '對魅惑的豁免檢定具優勢；魔法無法使你陷入睡眠。' });
  }
  if (raceId === 'half-orc') {
    traits.push({ kind: 'death', name: '堅韌不屈', text: '生命值降到 0 時改為恢復 1 點，不會倒地（每長休一次）。' });
  }

  // ---- 野蠻人 ----
  const barb = lv('barbarian');
  const bearHeart = passives.includes('heart-bear');
  const heartUnknown = sub('barbarian', 'wildheart', 3) && !passives.some((p) => p.startsWith('heart-'));
  if (barb >= 1) {
    const bear = '若野獸之心選蠻熊之心，狂暴時改為心靈以外全部傷害抗性';
    resistances.push(
      bearHeart
        ? { types: DAMAGE_TYPES.filter((t) => t !== '心靈'), source: '狂暴（蠻熊之心）', cond: 'rage' }
        : { types: PHYSICAL, source: '狂暴', cond: 'rage', note: heartUnknown ? bear : undefined },
    );
    addCondAdv(['STR'], '狂暴', 'rage');
  }
  if (barb >= 2) addAdv(['DEX'], '危機感知');
  if (barb >= 7) traits.push({ kind: 'status', name: '野性直覺', text: '先攻 +3，不會受驚。' });
  if (sub('barbarian', 'berserker', 6)) {
    traits.push({ kind: 'status', name: '無我狂暴', text: '狂亂時不會被魅惑或陷入恐慌。', cond: 'rage' });
  }
  if (barb >= 11) {
    traits.push({ kind: 'death', name: '堅韌狂暴', text: '狂暴時生命值降到 0，改為恢復 1 點（每短休一次）。', cond: 'rage' });
  }

  // ---- 武僧 ----
  const monk = lv('monk');
  if (monk >= 3) {
    const avg = 5.5 + mods.DEX + monk;
    traits.push({
      kind: 'reduce', name: '撥擋飛彈', cond: 'reaction',
      text: `遠程武器攻擊傷害減少 1d10 + 敏捷 + 武僧等級（平均 ${avg}）。`,
    });
  }
  if (monk >= 7) {
    traits.push({ kind: 'reduce', name: '反射閃避', text: '範圍效果的敏捷豁免成功時不受傷害，失敗只受一半。' });
    traits.push({ kind: 'status', name: '心如止水', text: '陷入魅惑或恐慌時自動消耗動作移除。' });
  }
  if (monk >= 10) {
    resistances.push({ types: ['毒素'], immune: true, source: '百病不侵' });
    traits.push({ kind: 'status', name: '百病不侵', text: '不會中毒，不受疾病影響。' });
  }

  // ---- 遊蕩者 ----
  const rogue = lv('rogue');
  if (rogue >= 5) traits.push({ kind: 'reduce', name: '直覺閃避', text: '被攻擊命中時，以反應使該次傷害減半。', cond: 'reaction' });
  if (rogue >= 7 && monk < 7) {
    traits.push({ kind: 'reduce', name: '反射閃避', text: '範圍效果的敏捷豁免成功時不受傷害，失敗只受一半。' });
  }

  // ---- 戰士 ----
  if (lv('fighter') >= 9) traits.push({ kind: 'save', name: '不屈', text: '豁免檢定失敗時可重擲（每長休一次）。', cond: 'resource' });

  // ---- 聖武士 ----
  const pal = lv('paladin');
  const auraBonus = pal >= 6 ? Math.max(1, mods.CHA) : 0;
  if (pal >= 3) traits.push({ kind: 'status', name: '神佑', text: '不受疾病影響。' });
  if (auraBonus) {
    traits.push({
      kind: 'save', name: '守護靈光', cond: 'aura',
      text: `你與附近盟友的豁免檢定 +${auraBonus}（魅力調整值，至少 1；已計入上方豁免）。`,
    });
  }
  if (sub('paladin', 'devotion', 7)) {
    traits.push({ kind: 'status', name: '奉獻靈光', text: '你與附近盟友不會被魅惑。', cond: 'aura' });
  }
  if (sub('paladin', 'ancients', 7)) {
    resistances.push({ types: [...DAMAGE_TYPES], source: '防衛靈光', cond: 'aura', note: '只限法術傷害' });
  }
  if (pal >= 10) traits.push({ kind: 'status', name: '勇氣靈光', text: '你與附近盟友不會陷入恐慌。', cond: 'aura' });

  // ---- 遊俠、德魯伊 ----
  if (lv('ranger') >= 8 || sub('druid', 'land', 6) || sub('barbarian', 'wildheart', 8)) {
    traits.push({ kind: 'status', name: '大地行者', text: '不受困難地形與植物表面影響。' });
  }
  if (sub('druid', 'land', 10)) {
    traits.push({ kind: 'status', name: '自然防護', text: '不會中毒、不受疾病影響；不會被元素生物與精類生物魅惑或恐慌。' });
  }

  // ---- 牧師 ----
  if (sub('cleric', 'light', 1)) {
    traits.push({ kind: 'reduce', name: '守禦閃光', text: '以反應使一次攻擊具劣勢。', cond: 'reaction' });
  }

  // ---- 術士 ----
  // 遊俠自然探索者：廢墟漂泊者（寒冷、火焰、毒素抗性）；獵人防禦戰術
  const wander: [string, DamageType][] = [['ne-cold', '寒冷'], ['ne-fire', '火焰'], ['ne-poison', '毒素']];
  for (const [id, t] of wander) if (passives.includes(id)) resistances.push({ types: [t], source: '廢墟漂泊者' });
  if (passives.includes('tac-steel')) traits.push({ kind: 'save', name: '鋼鐵意志', text: '對恐慌的豁免檢定具優勢。' });
  if (passives.includes('tac-escape')) traits.push({ kind: 'other', name: '衝出重圍', text: '對你的藉機攻擊具劣勢。' });
  if (passives.includes('tac-multiattack')) {
    traits.push({ kind: 'other', name: '多重攻擊防禦', text: '敵人攻擊命中你之後，它這回合之後的攻擊擲骰 −4（承受傷害面板已計入）。' });
  }
  if (passives.includes('heart-eagle')) traits.push({ kind: 'other', name: '飛鷹之心', text: '狂暴時，對你的藉機攻擊具劣勢。' });
  if (sub('sorcerer', 'storm', 6)) resistances.push({ types: ['閃電', '雷鳴'], source: '風暴之心' });
  if (sub('sorcerer', 'draconic', 6)) {
    const anc = DRACONIC_ANCESTRIES.find((a) => a.id === input.subclassChoices['sorcerer:ancestry']?.[0]);
    if (anc) {
      resistances.push({ types: [anc.element as DamageType], source: '元素親和', cond: 'resource', note: '消耗 1 術法點' });
    }
  }
  if (sub('sorcerer', 'shadow', 1)) {
    traits.push({ kind: 'death', name: '墳墓之力', text: '生命值降到 0 時改為恢復 1 點，不會倒地（每長休一次）。' });
  }

  // ---- 魔導士 ----
  const warlock = lv('warlock');
  if (sub('warlock', 'fiend', 1)) {
    const thp = input.abilities.CHA > 9 ? mods.CHA + warlock : warlock;
    traits.push({ kind: 'temphp', name: '黑暗祝福', text: `擊倒敵人時獲得 ${thp} 點臨時生命值（魅力調整值 + 魔導士等級）。` });
  }
  if (sub('warlock', 'fiend', 10)) {
    resistances.push({ types: [], source: '魔族體魄', cond: 'choice', note: '短休後任選一種傷害類型' });
  }
  if (sub('warlock', 'great-old-one', 10)) resistances.push({ types: ['心靈'], source: '思維之盾' });
  if (sub('warlock', 'archfey', 10)) traits.push({ kind: 'status', name: '誘導防禦', text: '不會被魅惑。' });
  if (input.invocations.includes('fiendish-vigour')) {
    traits.push({ kind: 'temphp', name: '魔族活力', text: '隨時施放 1 環虛假生命，獲得 7 點臨時生命值。' });
  }

  // ---- 法師 ----
  const wizard = lv('wizard');
  if (sub('wizard', 'abjuration', 2)) {
    traits.push({
      kind: 'reduce', name: '奧術守禦',
      text: `施放 1 環以上防護法術時建立屏障，最多 ${2 * wizard + mods.INT} 點（法師等級 × 2 + 智力調整值），先吸收傷害。`,
    });
  }
  if (sub('wizard', 'bladesinging', 2)) {
    const acBonus = wizard >= 9 ? 4 : wizard >= 5 ? 3 : 2;
    traits.push({ kind: 'other', name: '劍歌', text: `AC +${acBonus}、移動 +3 公尺、體質豁免檢定獲得加值（不計入 AC 欄位）。`, cond: 'resource' });
  }
  if (sub('wizard', 'bladesinging', 10)) {
    traits.push({ kind: 'reduce', name: '防禦之歌', text: '受到傷害時以反應消耗法術位，每環減少 5 點傷害。', cond: 'reaction' });
  }
  if (sub('wizard', 'necromancy', 10)) {
    resistances.push({ types: ['黯蝕'], source: '不死適應' });
    traits.push({ kind: 'status', name: '不死適應', text: '生命值上限不會被降低。' });
  }

  // ---- 專長 ----
  if (feat('heavy-armour-master')) {
    const on = armour?.type === 'heavy';
    traits.push({
      kind: 'reduce', name: '重甲大師',
      text: on ? '受到的非魔法揮砍、穿刺、鈍擊傷害各減 3。' : '需要穿重甲才生效（目前未穿重甲）。',
    });
  }
  if (feat('shield-master')) {
    traits.push({
      kind: 'reduce', name: '盾牌大師：格擋', cond: 'reaction',
      text: shield ? '法術要求敏捷豁免時，以反應使成功不受傷害、失敗只受一半。' : '需要裝備盾牌（目前沒有盾牌）。',
    });
  }
  if (feat('war-caster')) traits.push({ kind: 'save', name: '戰地施法者', text: '維持專注的豁免檢定具優勢。' });
  if (feat('alert')) traits.push({ kind: 'status', name: '警覺', text: '不會受驚。' });
  if (feat('dual-wielder')) traits.push({ kind: 'other', name: '雙持客', text: '雙持兩把近戰武器時 AC +1（裝備欄的副手只有盾牌，承傷面板可開關）。' });
  if (feat('dungeon-delver')) traits.push({ kind: 'save', name: '地城探索者', text: '對陷阱的豁免檢定具優勢，陷阱傷害減半。' });
  if (feat('defensive-duellist')) {
    traits.push({ kind: 'reduce', name: '防禦式決鬥', text: `持靈巧武器被近戰攻擊時，以反應使 AC +${profBonus}。`, cond: 'reaction' });
  }
  if (feat('lucky')) traits.push({ kind: 'save', name: '幸運', text: '消耗幸運點使豁免檢定具優勢（每長休 3 點）。', cond: 'resource' });

  // ---- 裝備 ----
  const saveDis: Partial<Record<AbilityKey, string[]>> = {};
  for (const i of gear.items) {
    if (i.resist) resistances.push({ types: i.resist, source: i.name });
    if (i.weaponResist) resistances.push({ types: PHYSICAL, source: i.name, note: '只限武器攻擊' });
    if (i.saveAdv) addAdv(i.saveAdv, i.name);
    if (i.spellSaveAdv) addCondAdv(ORDER, i.name, 'spell');
    i.saveDis?.forEach((a) => (saveDis[a] ??= []).push(i.name));
    if (i.reduction) traits.push({ kind: 'reduce', name: i.name, text: `受到的所有傷害減少 ${i.reduction}。` });
    if (i.critImmune) traits.push({ kind: 'reduce', name: i.name, text: '不會被致命一擊（命中改為一般傷害）。' });
    if (i.spellAttackDis) traits.push({ kind: 'reduce', name: i.name, text: '對你進行的法術攻擊擲骰具劣勢。' });
    if (i.spellSaves) traits.push({ kind: 'save', name: i.name, text: `對抗法術的豁免檢定 +${i.spellSaves}。` });
    if (i.immune) traits.push({ kind: 'status', name: i.name, text: `不會陷入${i.immune.join('、')}。` });
    if (i.trait) traits.push({ kind: i.trait.kind, name: i.name, text: i.trait.text, cond: i.trait.cond });
  }
  const itemSave = (a: AbilityKey) =>
    gear.items
      .map((i) => ({
        name: i.name,
        n: (i.saves ?? 0) + (i.saveBonus?.[a] ?? 0) + (gear.unarmouredOk ? i.unarmoured?.saves ?? 0 : 0),
      }))
      .filter((x) => x.n !== 0);
  const spellSaveBonus = gear.items.reduce((n, i) => n + (i.spellSaves ?? 0), 0);
  const saveDie = gear.items.reduce((n, i) => Math.max(n, i.saveDie ?? 0), 0);

  // ---- 豁免檢定 ----
  const profs = new Set(input.savingThrows);
  const saves: SaveInfo[] = ORDER.map((a) => {
    const proficient = profs.has(a);
    const parts = [`${NAMES[a]} ${sign(mods[a])}`];
    let bonus = mods[a];
    if (proficient) {
      bonus += profBonus;
      parts.push(`擅長 +${profBonus}`);
    }
    if (auraBonus) {
      bonus += auraBonus;
      parts.push(`守護靈光 +${auraBonus}`);
    }
    if (a === 'DEX' && feat('shield-master') && shield) {
      bonus += 2;
      parts.push('盾牌大師 +2');
    }
    for (const x of itemSave(a)) {
      bonus += x.n;
      parts.push(`${x.name} ${sign(x.n)}`);
    }
    if (saveDie) parts.push(`+1d${saveDie}`);
    if (spellSaveBonus) parts.push(`對抗法術再 +${spellSaveBonus}`);
    return {
      ability: a, bonus, proficient, breakdown: parts.join('、'),
      advantage: adv[a] ?? [], condAdvantage: condAdv[a] ?? [], disadvantage: saveDis[a] ?? [],
      spellBonus: spellSaveBonus, die: saveDie,
    };
  });

  const resistMap: DefenceInfo['resistMap'] = {};
  for (const r of resistances) {
    if (r.cond || r.note) continue;
    for (const t of r.types) {
      if (r.immune) resistMap[t] = 'immune';
      else if (resistMap[t] !== 'immune') resistMap[t] = 'resist';
    }
  }

  const combat: DefenceInfo['combat'] = {
    flatReduction: feat('heavy-armour-master') && armour?.type === 'heavy' ? 3 : 0,
    evasion: monk >= 7 || rogue >= 7,
    deflectAvg: monk >= 3 ? 5.5 + mods.DEX + monk : undefined,
    bladesongAc: sub('wizard', 'bladesinging', 2) ? (wizard >= 9 ? 4 : wizard >= 5 ? 3 : 2) : undefined,
    dualWielder: feat('dual-wielder'),
    rage: barb >= 1,
    wildheart: heartUnknown,
    bearHeart,
    multiattackDefence: passives.includes('tac-multiattack'),
    uncannyDodge: rogue >= 5,
    defensiveDuellist: feat('defensive-duellist'),
    wardingFlare: sub('cleric', 'light', 1),
    shieldBlock: feat('shield-master') && shield,
    itemReduction: gear.items.reduce((n, i) => n + (i.reduction ?? 0), 0),
    weaponResist: gear.items.some((i) => i.weaponResist),
    critImmune: gear.items.some((i) => i.critImmune),
    spellAttackDis: gear.items.some((i) => i.spellAttackDis),
    displacement: gear.items.some((i) => i.id === 'cloak-of-displacement'),
    arcanicDefence: gear.items.some((i) => i.id === 'robe-of-supreme-defences') ? input.castingMod ?? 0 : undefined,
  };

  return { saves, resistances, traits, resistMap, combat };
}
