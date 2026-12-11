// 角色推導引擎：由 Build 選擇序列推導出角色的所有數值與已獲得能力

import { weaponProficiencies } from './weaponProf';
import { derivePassiveChoices } from './passiveChoices';
import { PASSIVE_OPTIONS } from '../data/classPassives';
import type { AbilityKey } from '../types';
import { proficiencyBonus, ABILITY_NAMES } from '../types';
import type { BuildState } from '../store/build';
import { CLASS_MAP } from '../data/classes';
import { RACE_MAP } from '../data/races';
import { FEAT_MAP, halfAsiAbility } from '../data/feats';
import { SPELL_MAP } from '../data/spells';
import { breathDice } from '../data/breathWeapons';
import { DRACONIC_ANCESTRIES } from '../data/subclassSpells';
import { MIRROR_OF_LOSS } from '../data/items';
import { resolveGear, sumItems } from './gear';
import { armourProficiencies, computeAc, type ArmourProf } from './armour';
import {
  PACT_BOON_MAP,
  TOME_CANTRIPS,
  TOME_DEEPENED_SPELLS,
  type PactBoonId,
} from '../data/pactBoons';
import {
  deriveSkills,
  type SkillEntry,
  type SkillChoiceState,
  type FavouredEnemyChoiceState,
} from './skills';
import { getCasters, effectiveCasterType, type CasterInfo } from './spellRules';
import {
  deriveGrants,
  deriveRaceGrants,
  deriveFeatGrants,
  type GrantedSpellGroup,
  type SpellChoiceState,
  type LandChoiceState,
} from './grants';
import { deriveClassOptions, type OptionChoiceState } from './classOptions';
import { deriveDefence, type DefenceInfo } from './defence';
import { INVOCATIONS, METAMAGIC } from '../data/classOptions';
import {
  FULL_CASTER_SLOTS,
  HALF_CASTER_SLOTS,
  THIRD_CASTER_SLOTS,
  RANGER_SLOTS,
  ARCANE_TRICKSTER_SLOTS,
  MULTICLASS_CASTER_MODIFIER,
  PACT_MAGIC,
} from '../data/progressions';

export interface DerivedFeature {
  name: string;
  desc: string;
  source: string;
  level?: number;
}

export interface DerivedSpellcasting {
  classId: string;
  /** 使用的法術表（奧法騎士／詭術師 = wizard） */
  listClassId: string;
  className: string;
  ability: AbilityKey;
  dc: number;
  attackBonus: number;
}

export interface DerivedCharacter {
  totalLevel: number;
  classLevels: { classId: string; level: number; subclassId?: string; pactBoon?: PactBoonId }[];
  abilities: Record<AbilityKey, number>;
  mods: Record<AbilityKey, number>;
  profBonus: number;
  hp: number;
  ac: number;
  acNote: string;
  /** 護甲擅長（輕甲／中甲／重甲／盾牌） */
  armourProfs: ArmourProf[];
  /** 擅長的武器（weapons 的 id） */
  weaponProfs: string[];
  /** 職業被動選擇（戰鬥風格、自然探索者、獵人的獵物、野獸之心、戰技…） */
  passiveChoices: OptionChoiceState[];
  /** 已選的職業被動（classPassives 的 id） */
  passives: string[];
  speed: number;
  initiative: number;
  savingThrows: AbilityKey[];
  /** 全部 18 項技能的擅長／專精狀態與加值 */
  skills: SkillEntry[];
  skillChoices: SkillChoiceState[];
  favouredEnemies: FavouredEnemyChoiceState[];
  features: DerivedFeature[];
  spellcasting: DerivedSpellcasting[];
  /** 各施法職業的習得規則 */
  casters: CasterInfo[];
  /** 目前生效的已選法術（已排除超出環數上限或不屬於該法術表的） */
  knownSpells: {
    classId: string;
    className: string;
    cantrips: string[];
    /** 習得法術，或準備的法術 */
    spells: string[];
    /** 法師的法術書 */
    book?: string[];
  }[];
  /** 子職業等來源賦予的法術（常備或擴充法術表） */
  grantedSpells: GrantedSpellGroup[];
  spellChoices: SpellChoiceState[];
  landChoices: LandChoiceState[];
  /** 魔能祈喚／超魔的逐級選擇 */
  optionChoices: OptionChoiceState[];
  /** 生效的魔能祈喚 id */
  invocations: string[];
  /** 生效的超魔 id */
  metamagic: string[];
  /**
   * 每個可施放法術（已選＋常備＋種族）的豁免檢定 DC 與法術攻擊加值；
   * fixedLevel = 不消耗法術位、固定以此環數施放（只由種族取得時）
   */
  spellStats: Record<
    string,
    {
      dc: number;
      attackBonus: number;
      fixedLevel?: number;
      /** 覆寫傷害骰／道數（四象宗 9 級強化） */
      dice?: string;
      rays?: number;
    }
  >;
  /** 風暴術士「風暴之心」對周圍敵人的傷害（術士 6 級起） */
  stormHeart?: number;
  /** 龍族血脈 6 級元素親和：該傷害類型的法術傷害 + 魅力調整值 */
  elementalAffinity?: { element: string; bonus: number };
  /** 元素導師選擇的元素（可選兩次不同元素） */
  elementalAdept: string[];
  /** 法術攻擊的致命一擊門檻（法術狙擊每個 −1） */
  spellCritRange: number;
  /** 共用法術位（多職業合算），索引 = 環數-1 */
  sharedSlots: number[];
  pactSlots?: { slots: number; slotLevel: number };
  /** 物品、靈藥、失落之鏡對屬性的實際影響與其他效果說明 */
  itemNotes: string[];
  /** 物品給的攻擊擲骰加值（武器與法術攻擊都算） */
  itemAttackBonus: number;
  /** 豁免檢定、抗性、傷害減免、狀態免疫等防禦數值 */
  defence: DefenceInfo;
  warnings: string[];
}

/** 亞種速度覆寫 */
const SUBRACE_SPEED: Record<string, number> = {
  'wood-elf': 10.5,
  'wood-half-elf': 10.5,
};

const mod = (score: number) => Math.floor((score - 10) / 2);

export function deriveCharacter(build: BuildState): DerivedCharacter {
  const warnings: string[] = [];

  // ---- 職業等級統計（保持首職業順序）----
  const classLevels: DerivedCharacter['classLevels'] = [];
  for (const lv of build.levels) {
    const entry = classLevels.find((c) => c.classId === lv.classId);
    if (entry) {
      entry.level += 1;
      if (lv.subclassId) entry.subclassId = lv.subclassId;
      if (lv.pactBoon && lv.classId === 'warlock' && entry.level === 3) entry.pactBoon = lv.pactBoon;
    } else {
      classLevels.push({ classId: lv.classId, level: 1, subclassId: lv.subclassId });
    }
  }
  const totalLevel = build.levels.length;

  // ---- 最終屬性值 = Point Buy + 種族 +2/+1 + 專長 ASI ----
  const abilities: Record<AbilityKey, number> = { ...build.abilities };
  if (build.bonus2) abilities[build.bonus2] += 2;
  if (build.bonus1) abilities[build.bonus1] += 1;
  for (const lv of build.levels) {
    if (lv.featId === 'ability-improvement' && lv.asi) {
      abilities[lv.asi[0]] = Math.min(20, abilities[lv.asi[0]] + 1);
      abilities[lv.asi[1]] = Math.min(20, abilities[lv.asi[1]] + 1);
    }
    // 半屬性專長 +1（演員、運動員、堅如磐石…）
    const half = halfAsiAbility(lv.featId, lv.featAbility);
    if (half) abilities[half] = Math.min(20, abilities[half] + 1);
  }
  // ---- 裝備、靈藥、失落之鏡（遊戲：先加 Ability(+n, 上限)，再套 AbilityOverrideMinimum）----
  const itemNotes: string[] = [];
  const eqp = build.equipment ?? {};
  const gear = resolveGear(eqp);
  const items = gear.items;
  const adds: { ability: AbilityKey; add: number; max?: number; source: string }[] = [
    ...items.flatMap((i) =>
      (i.effects ?? []).filter((e) => e.add !== undefined).map((e) => ({ ability: e.ability, add: e.add!, max: e.max, source: i.name }))),
    ...(eqp.mirror ? [{ ability: eqp.mirror, add: MIRROR_OF_LOSS.add, max: MIRROR_OF_LOSS.max, source: MIRROR_OF_LOSS.name }] : []),
  ];
  for (const a of adds) {
    const before = abilities[a.ability];
    // 有上限的加值：加完不超過上限、原本已超過則不變；沒有上限的（含減值）直接加
    abilities[a.ability] =
      a.max === undefined ? before + a.add : before >= a.max ? before : Math.min(a.max, before + a.add);
    itemNotes.push(
      abilities[a.ability] !== before
        ? `${a.source}：${ABILITY_NAMES[a.ability]} ${before} → ${abilities[a.ability]}`
        : `${a.source}：${ABILITY_NAMES[a.ability]}已達上限 ${a.max}，沒有效果`,
    );
  }
  for (const i of items) {
    for (const e of i.effects ?? []) {
      if (e.set === undefined) continue;
      const before = abilities[e.ability];
      abilities[e.ability] = Math.max(before, e.set);
      itemNotes.push(
        e.set > before
          ? `${i.name}：${ABILITY_NAMES[e.ability]} ${before} → ${e.set}`
          : `${i.name}：${ABILITY_NAMES[e.ability]}已是 ${before}，沒有效果`,
      );
    }
  }
  const itemAttackBonus = sumItems(items, (i) => i.attackBonus);
  // 法術攻擊另有只加法術的加值（魔網兜帽…），法術豁免 DC 加值
  const itemSpellAttack = itemAttackBonus + sumItems(items, (i) => i.spellAttack);
  const itemSpellDc = sumItems(items, (i) => i.spellDc);

  const mods = Object.fromEntries(
    (Object.keys(abilities) as AbilityKey[]).map((k) => [k, mod(abilities[k])]),
  ) as Record<AbilityKey, number>;

  // ---- HP ----
  const hasTough = build.levels.some((l) => l.featId === 'tough');
  const goldDwarf = build.subraceId === 'gold-dwarf';
  // 龍族韌性：遊戲 IncreaseMaxHP(ClassLevel(Sorcerer))，依術士等級
  const draconicLevel = classLevels.find((c) => c.classId === 'sorcerer' && c.subclassId === 'draconic')?.level ?? 0;
  let hp = 0;
  build.levels.forEach((lv, i) => {
    const die = CLASS_MAP[lv.classId]?.hitDie ?? 8;
    hp += i === 0 ? die + mods.CON : Math.floor(die / 2) + 1 + mods.CON;
  });
  if (hasTough) hp += 2 * totalLevel;
  if (goldDwarf) hp += totalLevel;
  hp += draconicLevel;
  hp = Math.max(totalLevel, hp);

  // ---- AC（護甲、盾牌、無甲防禦）----
  const featIds = build.levels.map((l) => l.featId).filter((f): f is string => !!f);
  const armourProfs = armourProficiencies({
    firstClassId: build.levels[0]?.classId,
    classLevels,
    raceId: build.raceId,
    subraceId: build.subraceId,
    featIds,
    favouredEnemyIds: Object.entries(build.subclassChoices ?? {})
      .filter(([k]) => k.startsWith('skill:fe:'))
      .flatMap(([, v]) => v),
  });
  const weaponProfs = weaponProficiencies({
    firstClassId: build.levels[0]?.classId,
    classLevels,
    raceId: build.raceId,
    featWeapons: build.levels.filter((l) => l.featId === 'weapon-master').flatMap((l) => l.featWeapons ?? []),
    equipment: build.equipment,
  });
  const levelOf = (id: string) => classLevels.find((c) => c.classId === id)?.level ?? 0;
  // ---- 職業被動選擇 ----
  const passiveResult = derivePassiveChoices(classLevels, build.subclassChoices ?? {});
  // 戰技專家專長的兩個戰技也算進來（與戰鬥大師已選的重複就不重複列）
  const featManoeuvres = build.levels
    .filter((l) => l.featId === 'martial-adept')
    .flatMap((l) => (l.featManoeuvres ?? []).filter((id) => id.startsWith('man-')));
  const passives = [...new Set([...passiveResult.passives, ...featManoeuvres])];
  build.levels.forEach((l) => {
    if (l.featId === 'martial-adept' && (l.featManoeuvres ?? []).length < 2) {
      warnings.push(`戰技專家：還有 ${2 - (l.featManoeuvres ?? []).length} 個戰技未選（在等級升級區）。`);
    }
  });
  for (const c of passiveResult.choices) {
    const title = c.label.replace(/：選.*$/, '');
    if (c.selected.length < c.count) warnings.push(`${title}：還有 ${c.count - c.selected.length} 個未選（在職業區）。`);
  }
  // 防禦戰鬥風格：舊存檔用裝備區的勾選（還沒選戰鬥風格時才看）
  const styleChosen = passiveResult.choices.some((c) => c.key.includes(':style') && c.selected.length > 0);
  const hasStyleFeature = levelOf('fighter') >= 1 || levelOf('paladin') >= 2 || levelOf('ranger') >= 2;
  const defenceStyle = passives.includes('fs-defence') || (!styleChosen && hasStyleFeature && !!build.equipment?.defence);
  const acResult = computeAc({
    mods,
    equipment: build.equipment ?? {},
    profs: armourProfs,
    hasBarb: levelOf('barbarian') > 0,
    hasMonk: levelOf('monk') > 0,
    draconic: draconicLevel > 0,
    mediumArmourMaster: featIds.includes('medium-armour-master'),
    defenceStyle,
  });
  const ac = acResult.ac;
  const acNote = acResult.note;
  warnings.push(...acResult.warnings);

  // ---- 速度 ----
  const race = build.raceId ? RACE_MAP[build.raceId] : undefined;
  let speed = race?.speed ?? 9;
  if (build.subraceId && SUBRACE_SPEED[build.subraceId]) speed = SUBRACE_SPEED[build.subraceId];

  // ---- 豁免檢定（身兼多職規則：僅首職業）----
  const firstClass = build.levels[0] ? CLASS_MAP[build.levels[0].classId] : undefined;
  const savingThrows = [...(firstClass?.savingThrows ?? [])];
  // 堅如磐石：選定屬性的豁免檢定擅長
  for (const lv of build.levels) {
    const half = halfAsiAbility(lv.featId, lv.featAbility);
    if (half && FEAT_MAP[lv.featId!]?.saveProficiency && !savingThrows.includes(half)) {
      savingThrows.push(half);
    }
  }
  // 幽域追獵者 7 級「鋼鐵意志」：感知與智力豁免檢定擅長（遊戲 Boosts）
  if (classLevels.some((c) => c.classId === 'ranger' && c.subclassId === 'gloom-stalker' && c.level >= 7)) {
    for (const a of ['WIS', 'INT'] as AbilityKey[]) if (!savingThrows.includes(a)) savingThrows.push(a);
  }

  // ---- 魔能祈喚、超魔 ----
  const classOptions = deriveClassOptions(classLevels, build.subclassChoices ?? {});
  for (const ch of classOptions.choices) {
    const title = ch.label.replace(/：選.*$/, '');
    if (ch.selected.length > ch.count) {
      warnings.push(`${title}：選了 ${ch.selected.length} 個，上限 ${ch.count} 個。`);
    } else if (ch.selected.length < ch.count) {
      warnings.push(`${title}：還有 ${ch.count - ch.selected.length} 個未選（在法術選擇區）。`);
    }
  }

  // ---- 技能 ----
  const skillResult = deriveSkills(
    build,
    classLevels,
    mods,
    totalLevel > 0 ? proficiencyBonus(totalLevel) : 2,
    classOptions.invocations,
    passives,
  );
  warnings.push(...skillResult.warnings);

  // ---- 特性清單 ----
  const features: DerivedFeature[] = [];
  if (race) {
    for (const t of race.traits) features.push({ name: t, desc: '', source: race.name });
    const sub = race.subraces.find((s) => s.id === build.subraceId);
    if (sub) for (const t of sub.traits) features.push({ name: t, desc: '', source: sub.name });
  }
  for (const { classId, level, subclassId } of classLevels) {
    const cls = CLASS_MAP[classId];
    if (!cls) continue;
    for (const f of cls.features) {
      if (f.level <= level && f.nameEn !== 'Feat') {
        features.push({ name: f.name, desc: f.desc, source: cls.name, level: f.level });
      }
    }
    if (subclassId) {
      const sub = cls.subclasses.find((s) => s.id === subclassId);
      if (sub) features.push({ name: `${cls.subclassTitle}：${sub.name}`, desc: sub.desc, source: cls.name, level: cls.subclassLevel });
    }
    const pact = classLevels.find((c) => c.classId === classId)?.pactBoon;
    if (pact) {
      const def = PACT_BOON_MAP[pact];
      features.push({ name: `魔契恩澤：${def.name}`, desc: def.desc, source: cls.name, level: 3 });
      if (level >= 5) {
        features.push({ name: `加深魔契：${def.name}`, desc: def.deepened, source: cls.name, level: 5 });
      }
    }
  }
  for (const lv of build.levels) {
    if (lv.featId && lv.featId !== 'ability-improvement') {
      const feat = FEAT_MAP[lv.featId];
      if (feat) features.push({ name: `專長：${feat.name}`, desc: feat.desc, source: '專長' });
    }
  }

  for (const c of passiveResult.choices) {
    const title = c.label.replace(/（.*$/, '');
    const lvl = Number(c.key.match(/(\d+)$/)?.[1] ?? 0);
    for (const id of c.selected) {
      const o = c.options.find((x) => x.id === id);
      if (o) features.push({ name: `${title}：${o.name}`, desc: o.desc, source: CLASS_MAP[c.classId]?.name ?? '', level: lvl });
    }
  }
  for (const id of featManoeuvres) {
    const o = PASSIVE_OPTIONS.man.find((x) => x.id === id);
    if (o) features.push({ name: `戰技專家：${o.name}`, desc: o.desc, source: '專長' });
  }
  for (const id of classOptions.invocations) {
    const d = INVOCATIONS.find((x) => x.id === id)!;
    features.push({ name: `魔能祈喚：${d.name}`, desc: d.desc, source: '魔導士', level: d.level });
  }
  for (const id of classOptions.metamagic) {
    const d = METAMAGIC.find((x) => x.id === id)!;
    features.push({ name: `超魔：${d.name}`, desc: `${d.desc}（${d.cost}）`, source: '術士', level: d.level });
  }

  // ---- 龍族血脈：龍族血統（1 級）與元素親和（6 級）----
  const draconicSorc = classLevels.find((c) => c.classId === 'sorcerer' && c.subclassId === 'draconic');
  const ancestry = draconicSorc
    ? DRACONIC_ANCESTRIES.find((a) => a.id === build.subclassChoices?.['sorcerer:ancestry']?.[0])
    : undefined;
  if (draconicSorc && !ancestry) warnings.push('龍族血脈：尚未選擇龍族血統（在法術選擇區的術士卡片）。');
  if (ancestry) {
    features.push({
      name: `龍族血統：${ancestry.name}`, source: '術士', level: 1,
      desc: `獲得${SPELL_MAP[ancestry.spell]?.name ?? ancestry.spell}（常備）。`,
    });
  }
  const elementalAffinity =
    draconicSorc && ancestry && draconicSorc.level >= 6
      ? { element: ancestry.element, bonus: mods.CHA }
      : undefined;
  if (elementalAffinity) {
    features.push({
      name: '元素親和', source: '術士', level: 6,
      desc: `${elementalAffinity.element}傷害的法術，傷害 + 魅力調整值（${elementalAffinity.bonus}）。`,
    });
  }

  // ---- 法術位（多職業合算規則）----
  let sharedSlots: number[] = [0, 0, 0, 0, 0, 0];
  const slotCasters = classLevels.filter((c) => {
    const t = effectiveCasterType(c);
    return t === 'full' || t === 'half' || t === 'third';
  });
  if (slotCasters.length === 1) {
    const c = slotCasters[0];
    const t = effectiveCasterType(c);
    // 詭術師 10 級的 6／2 只在 10 級之前沒兼職時保留（bg3.wiki〈Arcane Trickster〉）
    let rogueCount = 0;
    const rogueTenth = build.levels.findIndex((l) => l.classId === 'rogue' && ++rogueCount === 10);
    const firstOther = build.levels.findIndex((l) => l.classId !== 'rogue');
    const atAltered = c.classId === 'rogue' && rogueTenth >= 0 && (firstOther < 0 || firstOther > rogueTenth);
    const table = t === 'full' ? FULL_CASTER_SLOTS
      : t === 'half' ? (c.classId === 'ranger' ? RANGER_SLOTS : HALF_CASTER_SLOTS)
        : atAltered ? ARCANE_TRICKSTER_SLOTS : THIRD_CASTER_SLOTS;
    sharedSlots = table[c.level - 1];
  } else if (slotCasters.length > 1) {
    // 遊戲：各職業等級 × 係數（全 1、半 0.5、三分之一 0.34）相加後無條件捨去（bg3.wiki〈Spells〉）
    let casterLevel = 0;
    for (const c of slotCasters) {
      const t = effectiveCasterType(c) as 'full' | 'half' | 'third';
      casterLevel += c.level * MULTICLASS_CASTER_MODIFIER[t];
    }
    const esl = Math.floor(casterLevel + 1e-9);
    if (esl > 0) sharedSlots = FULL_CASTER_SLOTS[Math.min(12, esl) - 1];
  }
  const warlock = classLevels.find((c) => c.classId === 'warlock');
  const pactSlots = warlock ? PACT_MAGIC[warlock.level - 1] : undefined;

  // ---- 施法 ----
  const profBonus = totalLevel > 0 ? proficiencyBonus(totalLevel) : 2;
  const casters = getCasters(classLevels, mods);
  // 法師可從卷軸抄寫、準備任何「有法術位可施放」的環數，身兼多職的共用法術位也算
  // （例如法師 1 級＋其他施法職業，可抄寫 6 環的鏈狀閃電）
  const topSharedSlot = sharedSlots.reduce((top, n, i) => (n > 0 ? i + 1 : top), 0);
  for (const c of casters) {
    if (c.spellbook !== undefined && topSharedSlot > c.maxSpellLevel) {
      c.maxSpellLevel = topSharedSlot;
      c.note = `${c.note ?? ''}身兼多職時，可抄寫與準備共用法術位最高 ${topSharedSlot} 環的法術（升級學到的仍以法師等級為限，其餘視為抄寫卷軸）。`;
    }
  }
  const spellcasting: DerivedSpellcasting[] = casters.map((c) => ({
    classId: c.classId,
    listClassId: c.listClassId,
    className: c.className,
    ability: c.ability,
    dc: 8 + profBonus + mods[c.ability] + itemSpellDc,
    attackBonus: profBonus + mods[c.ability] + itemSpellAttack,
  }));

  // ---- 子職業賦予的法術 ----
  const classGrants = deriveGrants(classLevels, build.subclassChoices ?? {});
  // 書之魔契：3 個戲法；5 級加深魔契 3 個每長休一次的 3 環法術（不耗法術位）
  const tomeWarlock = classLevels.find((c) => c.classId === 'warlock' && c.pactBoon === 'tome');
  if (tomeWarlock) {
    const deepened = tomeWarlock.level >= 5 ? TOME_DEEPENED_SPELLS : [];
    classGrants.groups.push({
      classId: 'warlock',
      source: '書之魔契',
      ability: 'CHA',
      kind: 'always',
      spellIds: [...TOME_CANTRIPS, ...deepened],
      castLevels: Object.fromEntries(deepened.map((id) => [id, 3])),
      note: tomeWarlock.level >= 5 ? '操縱死屍、加速、召雷術各每長休一次，以 3 環施放、不耗法術位。' : undefined,
    });
  }
  if (classOptions.group) classGrants.groups.push(classOptions.group);
  const raceGrants = deriveRaceGrants(build.raceId, build.subraceId, totalLevel, build.subclassChoices ?? {});
  const featGrants = deriveFeatGrants(
    build.levels.map((l) => l.featId),
    build.subclassChoices ?? {},
    casters[0]?.ability ?? 'INT',
  );
  const grants = {
    groups: [...raceGrants.groups, ...featGrants.groups, ...classGrants.groups],
    spellChoices: [...raceGrants.spellChoices, ...featGrants.spellChoices, ...classGrants.spellChoices],
    landChoices: classGrants.landChoices,
  };
  for (const ch of grants.spellChoices) {
    if (ch.selected.length > ch.count) {
      warnings.push(`${ch.label}：選了 ${ch.selected.length} 個，上限 ${ch.count} 個。`);
    }
  }
  const grantedOf = (classId: string, kind: 'always' | 'expanded') =>
    new Set(
      grants.groups
        .filter((g) => g.classId === classId && g.kind === kind)
        .flatMap((g) => g.spellIds),
    );

  // ---- 已選法術驗證 ----
  const knownSpells = casters.map((c) => {
    const picks = build.spellPicks?.[c.classId] ?? { cantrips: [], spells: [] };
    const always = grantedOf(c.classId, 'always');
    const expanded = grantedOf(c.classId, 'expanded');
    const valid = (id: string, cantrip: boolean) => {
      const s = SPELL_MAP[id];
      if (!s || !(s.classes.includes(c.listClassId) || expanded.has(id))) return false;
      return cantrip ? s.level === 0 : s.level >= 1 && s.level <= c.maxSpellLevel;
    };
    // 已是常備法術的就不佔選擇名額
    const cantrips = picks.cantrips.filter((id) => !always.has(id) && valid(id, true));
    // 法師：法術書；準備的法術必須在法術書裡
    const book =
      c.spellbook !== undefined
        ? (picks.book ?? picks.spells).filter((id) => !always.has(id) && valid(id, false))
        : undefined;
    const spells = picks.spells.filter(
      (id) => !always.has(id) && valid(id, false) && (!book || book.includes(id)),
    );
    if (c.schoolRule) {
      const other = spells.filter((id) => !c.schoolRule!.schools.includes(SPELL_MAP[id].school)).length;
      if (other > c.schoolRule.maxOther) {
        warnings.push(
          `${c.className}：${c.schoolRule.schools.join('、')}以外的法術有 ${other} 個，目前最多 ${c.schoolRule.maxOther} 個。`,
        );
      }
    }
    const rest = [...picks.cantrips, ...picks.spells].filter((id) => !always.has(id));
    const offList = rest.filter((id) => {
      const s = SPELL_MAP[id];
      return !s || !(s.classes.includes(c.listClassId) || expanded.has(id));
    }).length;
    const notInBook = book
      ? picks.spells.filter((id) => !always.has(id) && valid(id, false) && !book.includes(id)).length
      : 0;
    if (notInBook > 0) {
      warnings.push(`${c.className}：有 ${notInBook} 個準備的法術不在法術書中，暫不生效。`);
    }
    const inactive = rest.length - cantrips.length - spells.length - offList - notInBook;
    if (offList > 0) {
      warnings.push(`${c.className}：有 ${offList} 個已選法術不在目前可用的法術表中（例如更換了子職業），暫不生效。`);
    }
    if (cantrips.length > c.cantrips) {
      warnings.push(`${c.className}：戲法選了 ${cantrips.length} 個，上限 ${c.cantrips} 個。`);
    }
    if (spells.length > c.spells) {
      warnings.push(`${c.className}：法術選了 ${spells.length} 個，上限 ${c.spells} 個。`);
    }
    if (inactive > 0) {
      warnings.push(`${c.className}：有 ${inactive} 個已選法術超出目前可用環數，暫不生效。`);
    }
    return { classId: c.classId, className: c.className, cantrips, spells, ...(book ? { book } : {}) };
  });

  // ---- 每個可施放法術的 DC／攻擊加值 ----
  const spellStats: DerivedCharacter['spellStats'] = {};
  const statFor = (ability: AbilityKey) => ({
    dc: 8 + profBonus + mods[ability] + itemSpellDc,
    attackBonus: profBonus + mods[ability] + itemSpellAttack,
  });
  // 職業來源優先（可用法術位升環），種族來源最後補上
  for (const g of classGrants.groups) {
    if (g.kind !== 'always') continue;
    for (const id of g.spellIds) {
      const fixedLevel = g.castLevels?.[id];
      spellStats[id] ??= { ...statFor(g.ability), ...(fixedLevel ? { fixedLevel } : {}) };
    }
  }
  for (const k of knownSpells) {
    const c = casters.find((x) => x.classId === k.classId)!;
    for (const id of [...k.cantrips, ...k.spells]) spellStats[id] ??= statFor(c.ability);
  }
  for (const g of [...raceGrants.groups, ...featGrants.groups]) {
    for (const id of g.spellIds) {
      spellStats[id] ??= {
        ...statFor(g.abilityOverride?.[id] ?? g.ability),
        fixedLevel: g.castLevels?.[id],
      };
    }
  }

  // 四象宗 9 級「精通元素施法」：多一顆傷害骰或多一道射線
  const fourElements = classLevels.find((c) => c.classId === 'monk' && c.subclassId === 'four-elements');
  if (fourElements && fourElements.level >= 9) {
    for (const [id, st] of Object.entries(spellStats)) {
      const imp = SPELL_MAP[id]?.improved;
      if (imp?.dice) st.dice = imp.dice;
      if (imp?.rays) st.rays = imp.rays;
    }
  }
  // 龍裔吐息：傷害骰依角色總等級
  for (const [id, st] of Object.entries(spellStats)) {
    if (SPELL_MAP[id]?.tag === '吐息') st.dice = breathDice(totalLevel);
  }
  // 清流鞭的豁免檢定 DC 以力量或敏捷較高者計算，而非感知
  if (spellStats['water-whip']) {
    spellStats['water-whip'].dc = 8 + profBonus + Math.max(mods.STR, mods.DEX) + itemSpellDc;
  }
  // 風暴術士 6 級「風暴之心」：施放閃電／雷鳴法術後，6 公尺內敵人受（術士等級 ÷ 2）傷害
  const storm = classLevels.find((c) => c.classId === 'sorcerer' && c.subclassId === 'storm');
  const stormHeart = storm && storm.level >= 6 ? Math.floor(storm.level / 2) : undefined;
  if (storm && stormHeart) {
    features.push({
      name: '風暴之心', source: '術士', level: 6,
      desc: `抵抗閃電與雷鳴傷害；施放 1 環以上的閃電或雷鳴法術後，6 公尺內敵人各受 ${stormHeart} 點閃電或雷鳴傷害（術士等級 ÷ 2）。`,
    });
  }
  // 風暴術士 11 級「風暴之怒」（遊戲 Progressions：StormSorcery 11 級 StormsFury）
  if (storm && storm.level >= 11) {
    features.push({
      name: '風暴之怒', source: '術士', level: 11,
      desc: `被近戰攻擊命中時，以反應對攻擊者造成 ${storm.level} 點閃電傷害（術士等級），力量豁免檢定失敗則被推開 6 公尺。屬於反擊，不計入每回合期望傷害。`,
    });
  }

  return {
    totalLevel,
    classLevels,
    abilities,
    mods,
    profBonus,
    hp,
    ac,
    acNote,
    armourProfs: [...armourProfs],
    weaponProfs: [...weaponProfs],
    passiveChoices: passiveResult.choices,
    passives,
    speed,
    // 警覺：先攻 +5
    initiative: mods.DEX + initiativeBonus(classLevels, featIds) + sumItems(items, (i) => i.initiative),
    savingThrows,
    skills: skillResult.skills,
    skillChoices: skillResult.choices,
    favouredEnemies: skillResult.favouredEnemies,
    features,
    spellcasting,
    casters,
    knownSpells,
    grantedSpells: grants.groups,
    spellChoices: grants.spellChoices,
    landChoices: grants.landChoices,
    optionChoices: classOptions.choices,
    invocations: classOptions.invocations,
    metamagic: classOptions.metamagic,
    spellStats,
    stormHeart,
    elementalAffinity,
    elementalAdept: [
      ...new Set(
        build.levels
          .filter((l) => l.featId === 'elemental-adept' && l.featElement)
          .map((l) => l.featElement!),
      ),
    ],
    spellCritRange: 20 - build.levels.filter((l) => l.featId === 'spell-sniper').length,
    sharedSlots,
    pactSlots,
    itemNotes,
    itemAttackBonus,
    defence: deriveDefence({
      classLevels,
      raceId: build.raceId,
      subraceId: build.subraceId,
      featIds,
      invocations: classOptions.invocations,
      mods,
      abilities,
      profBonus,
      savingThrows,
      equipment: build.equipment ?? {},
      subclassChoices: build.subclassChoices ?? {},
      passives,
      castingMod: spellcasting.length ? Math.max(...spellcasting.map((s) => mods[s.ability])) : undefined,
    }),
    warnings,
  };
}

/** 該職業在指定職業等級是否要選專長 */
/**
 * 先攻加值（遊戲 Boosts Initiative(N)）：警覺 +5、野性直覺（野蠻人 7 級）+3、
 * 懼怖伏兵（幽域追獵者 3 級）+3、膽大妄為（風流劍客 3 級：盜賊 5 級前 +2、5～9 級 +3、10 級起 +4）
 */
export function initiativeBonus(classLevels: { classId: string; level: number; subclassId?: string }[], featIds: string[]): number {
  const lv = (id: string) => classLevels.find((c) => c.classId === id);
  let n = featIds.includes('alert') ? 5 : 0;
  if ((lv('barbarian')?.level ?? 0) >= 7) n += 3;
  const ranger = lv('ranger');
  if (ranger && ranger.subclassId === 'gloom-stalker' && ranger.level >= 3) n += 3;
  const rogue = lv('rogue');
  if (rogue && rogue.subclassId === 'swashbuckler' && rogue.level >= 3) n += rogue.level >= 10 ? 4 : rogue.level >= 5 ? 3 : 2;
  return n;
}

export function featLevelsOf(classId: string): number[] {
  const cls = CLASS_MAP[classId];
  if (!cls) return [];
  return cls.features.filter((f) => f.nameEn === 'Feat').map((f) => f.level);
}
