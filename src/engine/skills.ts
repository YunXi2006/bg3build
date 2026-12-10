// 技能擅長與專精（以 bg3.wiki 的 BG3 規則為準）
// 選擇存在 build.subclassChoices，key 以 'skill:' 開頭

import type { AbilityKey } from '../types';
import type { BuildState } from '../store/build';
import { SKILLS } from '../data/skills';
import { CLASS_MAP } from '../data/classes';
import { RACE_MAP } from '../data/races';
import { BACKGROUNDS } from '../data/backgrounds';
import type { ClassLevelEntry } from './spellRules';

const ANY = SKILLS.map((s) => s.id);

/** 種族／亞種直接給予的技能擅長 */
const RACE_SKILLS: Record<string, string[]> = {
  elf: ['perception'],
  drow: ['perception'],
  'wood-elf': ['stealth'],
  'wood-half-elf': ['stealth'],
  'lightfoot-halfling': ['stealth'],
  'deep-gnome': ['stealth'],
};

/** 遊俠宿敵：選項與給予的技能擅長 */
export const FAVOURED_ENEMIES: { id: string; name: string; skill?: string; note?: string }[] = [
  { id: 'bounty-hunter', name: '賞金獵人', skill: 'investigation' },
  { id: 'keeper-of-the-veil', name: '面紗守護者', skill: 'arcana' },
  { id: 'mage-breaker', name: '法師破壞者', skill: 'arcana' },
  { id: 'ranger-knight', name: '遊俠騎士', skill: 'history', note: '另獲得重甲擅長' },
  { id: 'sanctified-stalker', name: '崇聖潛行者', skill: 'religion' },
];

/** 身兼多職（非首職業）時給予的技能：BG3 只有吟遊詩人、遊俠、遊蕩者 */
const MULTICLASS_SKILLS: Record<string, 'any' | 'class'> = {
  bard: 'any',
  ranger: 'class',
  rogue: 'class',
};

export interface SkillSource {
  key: string;
  name: string;
}

export interface SkillEntry {
  id: string;
  ability: AbilityKey;
  proficient: boolean;
  expertise: boolean;
  /** 吟遊詩人多面手（未擅長時加半個擅長加值） */
  jack: boolean;
  bonus: number;
  sources: SkillSource[];
}

export interface SkillChoiceState {
  key: string;
  source: string;
  label: string;
  count: number;
  options: string[];
  selected: string[];
  /** proficiency = 給擅長；expertise = 在已擅長技能上給專精；both = 擅長＋專精 */
  kind: 'proficiency' | 'expertise' | 'both';
}

export interface FavouredEnemyChoiceState {
  key: string;
  level: number;
  selected?: string;
}

export interface DerivedSkills {
  skills: SkillEntry[];
  choices: SkillChoiceState[];
  favouredEnemies: FavouredEnemyChoiceState[];
  warnings: string[];
}

export function deriveSkills(
  build: BuildState,
  classLevels: ClassLevelEntry[],
  mods: Record<AbilityKey, number>,
  profBonus: number,
  invocations: string[] = [],
  passives: string[] = [],
): DerivedSkills {
  const choicesStore = build.subclassChoices ?? {};
  const warnings: string[] = [];
  const prof = new Map<string, SkillSource[]>();
  const expertise = new Map<string, SkillSource[]>();
  const add = (map: Map<string, SkillSource[]>, id: string, src: SkillSource) => {
    const list = map.get(id) ?? [];
    if (!list.some((s) => s.key === src.key)) list.push(src);
    map.set(id, list);
  };
  const profChoices: SkillChoiceState[] = [];
  const expertiseChoices: SkillChoiceState[] = [];
  const choice = (
    key: string, source: string, label: string, count: number, options: string[],
    kind: SkillChoiceState['kind'],
  ) => {
    const selected = (choicesStore[key] ?? []).filter((id) => options.includes(id));
    if (selected.length > count) warnings.push(`${label}：選了 ${selected.length} 個，上限 ${count} 個。`);
    const state = { key, source, label, count, options, selected, kind };
    (kind === 'expertise' ? expertiseChoices : profChoices).push(state);
    return state;
  };

  // ---- 種族 ----
  const race = build.raceId ? RACE_MAP[build.raceId] : undefined;
  const sub = race?.subraces.find((s) => s.id === build.subraceId);
  for (const sid of RACE_SKILLS[build.raceId ?? ''] ?? []) add(prof, sid, { key: 'race', name: race!.name });
  for (const sid of RACE_SKILLS[build.subraceId ?? ''] ?? []) add(prof, sid, { key: 'subrace', name: sub!.name });
  if (build.raceId === 'human') {
    choice('skill:human', '人類多才', '人類多才：任選 1 項技能', 1, ANY, 'proficiency');
  }
  if (build.subraceId === 'rock-gnome') {
    add(expertise, 'history', { key: 'rock-gnome', name: '巖地侏工匠的知識' });
  }

  // ---- 背景 ----
  const bg = BACKGROUNDS.find((b) => b.id === build.backgroundId);
  if (bg) for (const sid of bg.skills) add(prof, sid, { key: 'background', name: `背景：${bg.name}` });

  // ---- 首職業 ----
  const firstClass = build.levels[0] ? CLASS_MAP[build.levels[0].classId] : undefined;
  if (firstClass) {
    for (const sid of build.skillIds) {
      if (firstClass.skillChoices.from.includes(sid)) {
        add(prof, sid, { key: 'class', name: firstClass.name });
      }
    }
  }

  // ---- 身兼多職、子職業、職業特性 ----
  classLevels.forEach((c, i) => {
    const cls = CLASS_MAP[c.classId];
    if (!cls) return;
    const mc = MULTICLASS_SKILLS[c.classId];
    if (i > 0 && mc) {
      choice(
        `skill:mc:${c.classId}`, `身兼多職（${cls.name}）`, `身兼多職（${cls.name}）：選 1 項技能`, 1,
        mc === 'any' ? ANY : cls.skillChoices.from, 'proficiency',
      );
    }
    if (c.classId === 'bard' && c.subclassId === 'lore' && c.level >= 3) {
      choice('skill:lore', '逸聞學院', '逸聞學院額外擅長：任選 3 項技能', 3, ANY, 'proficiency');
    }
    if (c.classId === 'cleric' && c.subclassId === 'knowledge') {
      choice(
        'skill:knowledge', '知識領域', '知識祝福：2 項技能的擅長與專精', 2,
        ['arcana', 'history', 'nature', 'religion'], 'both',
      );
    }
    if (c.classId === 'fighter' && c.subclassId === 'arcane-archer' && c.level >= 3) {
      add(prof, 'arcana', { key: 'arcane-archer', name: '魔射手學識' });
      add(prof, 'nature', { key: 'arcane-archer', name: '魔射手學識' });
    }
  });

  // ---- 魔能祈喚：誘導話術 ----
  if (invocations.includes('beguiling-influence')) {
    add(prof, 'deception', { key: 'beguiling-influence', name: '誘導話術' });
    add(prof, 'persuasion', { key: 'beguiling-influence', name: '誘導話術' });
  }

  // ---- 職業被動：城市追蹤者（巧手）、野獸面貌：狼（隱匿）、野獸面貌：老虎（求生） ----
  if (passives.includes('ne-urban')) add(prof, 'sleight-of-hand', { key: 'ne-urban', name: '城市追蹤者' });
  if (passives.includes('aspect-wolf')) add(prof, 'stealth', { key: 'aspect-wolf', name: '野獸面貌：狼' });
  if (passives.includes('aspect-tiger')) add(prof, 'survival', { key: 'aspect-tiger', name: '野獸面貌：老虎' });

  // ---- 遊俠宿敵 ----
  const favouredEnemies: FavouredEnemyChoiceState[] = [];
  const ranger = classLevels.find((c) => c.classId === 'ranger');
  if (ranger) {
    for (const lv of [1, 6, 10]) {
      if (lv > ranger.level) continue;
      const key = `skill:fe:${lv}`;
      const sel = choicesStore[key]?.[0];
      const fe = FAVOURED_ENEMIES.find((f) => f.id === sel);
      favouredEnemies.push({ key, level: lv, selected: fe?.id });
      if (fe?.skill) add(prof, fe.skill, { key, name: `宿敵：${fe.name}` });
    }
  }

  // ---- 專長 ----
  build.levels.forEach((lv, i) => {
    if (lv.featId === 'skilled') {
      choice(`skill:feat:${i}`, '熟習', `熟習（第 ${i + 1} 級專長）：任選 3 項技能`, 3, ANY, 'proficiency');
    }
    if (lv.featId === 'actor') {
      add(expertise, 'deception', { key: `actor:${i}`, name: '演員' });
      add(expertise, 'performance', { key: `actor:${i}`, name: '演員' });
    }
  });

  // 擅長類選擇生效
  for (const ch of profChoices) {
    for (const sid of ch.selected.slice(0, ch.count)) {
      add(prof, sid, { key: ch.key, name: ch.source });
      if (ch.kind === 'both') add(expertise, sid, { key: ch.key, name: ch.source });
    }
  }

  // ---- 專精（只能選已擅長的技能）----
  const proficientNow = SKILLS.filter((s) => prof.has(s.id)).map((s) => s.id);
  const expertiseSlots: [string, number][] = [
    ['rogue', 1], ['rogue', 6], ['bard', 3], ['bard', 10],
  ];
  for (const [classId, lv] of expertiseSlots) {
    const c = classLevels.find((x) => x.classId === classId);
    if (!c || c.level < lv) continue;
    const name = CLASS_MAP[classId]!.name;
    const ch = choice(
      `skill:exp:${classId}:${lv}`, `${name}專精`, `${name} ${lv} 級專精：選 2 項已擅長技能`, 2,
      proficientNow, 'expertise',
    );
    for (const sid of ch.selected.slice(0, ch.count)) add(expertise, sid, { key: ch.key, name: ch.source });
  }

  // ---- 加值 ----
  const bard = classLevels.find((c) => c.classId === 'bard');
  const hasJack = !!bard && bard.level >= 2;
  const skills: SkillEntry[] = SKILLS.map((s) => {
    const isExpert = expertise.has(s.id);
    const isProf = prof.has(s.id) || isExpert;
    const jack = hasJack && !isProf;
    const bonus =
      mods[s.ability] +
      (isExpert ? profBonus * 2 : isProf ? profBonus : jack ? Math.floor(profBonus / 2) : 0);
    return {
      id: s.id,
      ability: s.ability,
      proficient: isProf,
      expertise: isExpert,
      jack,
      bonus,
      sources: [...(prof.get(s.id) ?? []), ...(expertise.get(s.id) ?? [])].filter(
        (src, idx, arr) => arr.findIndex((x) => x.key === src.key) === idx,
      ),
    };
  });

  return { skills, choices: [...profChoices, ...expertiseChoices], favouredEnemies, warnings };
}
