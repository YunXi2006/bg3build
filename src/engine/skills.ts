// 技能熟練與專精（以 bg3.wiki 的 BG3 規則為準）
// 選擇存在 build.subclassChoices，key 以 'skill:' 開頭

import type { AbilityKey } from '../types';
import type { BuildState } from '../store/build';
import { SKILLS } from '../data/skills';
import { CLASS_MAP } from '../data/classes';
import { RACE_MAP } from '../data/races';
import { BACKGROUNDS } from '../data/backgrounds';
import type { ClassLevelEntry } from './spellRules';

const ANY = SKILLS.map((s) => s.id);

/** 種族／子種族直接給予的技能熟練 */
const RACE_SKILLS: Record<string, string[]> = {
  elf: ['perception'],
  drow: ['perception'],
  'wood-elf': ['stealth'],
  'wood-half-elf': ['stealth'],
  'lightfoot-halfling': ['stealth'],
  'deep-gnome': ['stealth'],
};

/** 遊俠宿敵：選項與給予的技能熟練 */
export const FAVOURED_ENEMIES: { id: string; name: string; skill?: string; note?: string }[] = [
  { id: 'bounty-hunter', name: '賞金獵人', skill: 'investigation' },
  { id: 'keeper-of-the-veil', name: '帷幕守護者', skill: 'arcana' },
  { id: 'mage-breaker', name: '法師剋星', skill: 'arcana' },
  { id: 'ranger-knight', name: '遊俠騎士', skill: 'history', note: '另獲得重甲熟練' },
  { id: 'sanctified-stalker', name: '聖化追獵者', skill: 'religion' },
];

/** 兼職（非首職業）時給予的技能：BG3 只有吟遊詩人、遊俠、盜賊 */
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
  /** 吟遊詩人萬事通（未熟練時加半個熟練加值） */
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
  /** proficiency = 給熟練；expertise = 在已熟練技能上給專精；both = 熟練＋專精 */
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
    add(expertise, 'history', { key: 'rock-gnome', name: '岩侏儒工匠知識' });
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

  // ---- 兼職、子職業、職業特性 ----
  classLevels.forEach((c, i) => {
    const cls = CLASS_MAP[c.classId];
    if (!cls) return;
    const mc = MULTICLASS_SKILLS[c.classId];
    if (i > 0 && mc) {
      choice(
        `skill:mc:${c.classId}`, `兼職${cls.name}`, `兼職${cls.name}：選 1 項技能`, 1,
        mc === 'any' ? ANY : cls.skillChoices.from, 'proficiency',
      );
    }
    if (c.classId === 'bard' && c.subclassId === 'lore' && c.level >= 3) {
      choice('skill:lore', '學識學院', '學識學院額外熟練：任選 3 項技能', 3, ANY, 'proficiency');
    }
    if (c.classId === 'cleric' && c.subclassId === 'knowledge') {
      choice(
        'skill:knowledge', '知識領域', '知識祝福：2 項技能的熟練與專精', 2,
        ['arcana', 'history', 'nature', 'religion'], 'both',
      );
    }
    if (c.classId === 'fighter' && c.subclassId === 'arcane-archer' && c.level >= 3) {
      add(prof, 'arcana', { key: 'arcane-archer', name: '奧術射手學識' });
      add(prof, 'nature', { key: 'arcane-archer', name: '奧術射手學識' });
    }
  });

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
      choice(`skill:feat:${i}`, '多藝', `多藝（第 ${i + 1} 級專長）：任選 3 項技能`, 3, ANY, 'proficiency');
    }
    if (lv.featId === 'actor') {
      add(expertise, 'deception', { key: `actor:${i}`, name: '演員' });
      add(expertise, 'performance', { key: `actor:${i}`, name: '演員' });
    }
  });

  // 熟練類選擇生效
  for (const ch of profChoices) {
    for (const sid of ch.selected.slice(0, ch.count)) {
      add(prof, sid, { key: ch.key, name: ch.source });
      if (ch.kind === 'both') add(expertise, sid, { key: ch.key, name: ch.source });
    }
  }

  // ---- 專精（只能選已熟練的技能）----
  const proficientNow = SKILLS.filter((s) => prof.has(s.id)).map((s) => s.id);
  const expertiseSlots: [string, number][] = [
    ['rogue', 1], ['rogue', 6], ['bard', 3], ['bard', 10],
  ];
  for (const [classId, lv] of expertiseSlots) {
    const c = classLevels.find((x) => x.classId === classId);
    if (!c || c.level < lv) continue;
    const name = CLASS_MAP[classId]!.name;
    const ch = choice(
      `skill:exp:${classId}:${lv}`, `${name}專精`, `${name} ${lv} 級專精：選 2 項已熟練技能`, 2,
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
