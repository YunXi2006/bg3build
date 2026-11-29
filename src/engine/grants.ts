// 子職業／本職業額外賦予的法術：常備法術、擴充法術表、以及需要玩家選擇的項目

import type { AbilityKey } from '../types';
import { CLASS_MAP } from '../data/classes';
import { SPELLS, SPELL_MAP } from '../data/spells';
import {
  SUBCLASS_SPELLS,
  LANDS,
  LAND_LEVELS,
  LAND_SPELLS,
  type SpellChoiceDef,
} from '../data/subclassSpells';
import { RACE_SPELLS } from '../data/raceSpells';
import { effectiveCasterType, maxSpellLevelFor, type ClassLevelEntry } from './spellRules';

/** 種族法術群組使用的 classId */
export const RACE_SOURCE = 'race';

export interface GrantedSpellGroup {
  /** 來源職業，種族法術為 RACE_SOURCE */
  classId: string;
  source: string;
  ability: AbilityKey;
  /** always = 常備（不佔名額）；expanded = 加入可選法術表 */
  kind: 'always' | 'expanded';
  spellIds: string[];
  note?: string;
  /** 不消耗法術位、固定環位施放的法術（種族法術） */
  castLevels?: Record<string, number>;
  abilityOverride?: Record<string, AbilityKey>;
}

export interface SpellChoiceState {
  /** 存在 build.subclassChoices 的 key */
  key: string;
  classId: string;
  source: string;
  label: string;
  count: number;
  options: string[];
  selected: string[];
}

export interface LandChoiceState {
  key: string;
  classId: string;
  level: number;
  selected?: string;
}

export interface DerivedGrants {
  groups: GrantedSpellGroup[];
  spellChoices: SpellChoiceState[];
  landChoices: LandChoiceState[];
}

function poolOf(choice: SpellChoiceDef, c: ClassLevelEntry): string[] {
  if (Array.isArray(choice.pool)) return choice.pool.filter((id) => SPELL_MAP[id]);
  const { minLevel, maxLevel, excludeClass, onlyClass } = choice.pool;
  const max = maxLevel === 'class' ? maxSpellLevelFor(effectiveCasterType(c), c.level) : maxLevel;
  return SPELLS.filter(
    (s) =>
      s.level >= minLevel &&
      s.level <= max &&
      (!excludeClass || !s.classes.includes(excludeClass)) &&
      (!onlyClass || s.classes.includes(onlyClass)),
  ).map((s) => s.id);
}

/** 種族／子種族的法術，以角色總等級解鎖 */
export function deriveRaceGrants(
  raceId: string | undefined,
  subraceId: string | undefined,
  characterLevel: number,
  choices: Record<string, string[]>,
): DerivedGrants {
  const groups: GrantedSpellGroup[] = [];
  const spellChoices: SpellChoiceState[] = [];
  const level = Math.max(1, characterLevel);

  for (const key of [raceId, subraceId]) {
    const def = key ? RACE_SPELLS[key] : undefined;
    if (!def) continue;
    const spellIds = def.grants.filter((s) => s.level <= level).flatMap((s) => s.spells);

    for (const ch of def.choices ?? []) {
      if (ch.level > level) continue;
      const ck = `${RACE_SOURCE}:${ch.id}`;
      const options = poolOf(ch, { classId: RACE_SOURCE, level });
      const selected = (choices[ck] ?? []).filter((id) => options.includes(id));
      spellChoices.push({
        key: ck, classId: RACE_SOURCE, source: def.name, label: ch.label, count: ch.count, options, selected,
      });
      spellIds.push(...selected.slice(0, ch.count));
    }

    const ids = [...new Set(spellIds)].filter((id) => SPELL_MAP[id]);
    const castLevels: Record<string, number> = {};
    for (const id of ids) {
      const s = SPELL_MAP[id];
      if (s.level > 0) castLevels[id] = def.castLevels?.[id] ?? s.level;
    }
    groups.push({
      classId: RACE_SOURCE,
      source: def.name,
      ability: def.ability,
      kind: 'always',
      spellIds: ids,
      note: def.note,
      castLevels,
      abilityOverride: def.abilityOverride,
    });
  }

  return { groups, spellChoices, landChoices: [] };
}

export function deriveGrants(
  classLevels: ClassLevelEntry[],
  choices: Record<string, string[]>,
): DerivedGrants {
  const groups: GrantedSpellGroup[] = [];
  const spellChoices: SpellChoiceState[] = [];
  const landChoices: LandChoiceState[] = [];

  for (const c of classLevels) {
    const cls = CLASS_MAP[c.classId];
    if (!cls) continue;
    const thirdCaster = cls.casterType === 'none' && effectiveCasterType(c) === 'third';
    const keys = [c.classId, c.subclassId ? `${c.classId}:${c.subclassId}` : undefined];

    for (const key of keys) {
      const def = key ? SUBCLASS_SPELLS[key] : undefined;
      if (!def) continue;
      const ability: AbilityKey = def.ability ?? (thirdCaster ? 'INT' : cls.spellcastingAbility) ?? 'WIS';
      const spellIds = def.grants.filter((s) => s.level <= c.level).flatMap((s) => s.spells);
      let hasChoice = false;

      if (def.lands) {
        for (const lv of LAND_LEVELS) {
          if (lv > c.level) continue;
          const ck = `${c.classId}:land${lv}`;
          const sel = choices[ck]?.[0];
          const valid = LANDS.some((l) => l.id === sel) ? sel : undefined;
          landChoices.push({ key: ck, classId: c.classId, level: lv, selected: valid });
          hasChoice = true;
          if (valid) spellIds.push(...LAND_SPELLS[valid][lv]);
        }
      }

      for (const ch of def.choices ?? []) {
        if (ch.level > c.level) continue;
        const ck = `${c.classId}:${ch.id}`;
        const options = poolOf(ch, c);
        const selected = (choices[ck] ?? []).filter((id) => options.includes(id));
        spellChoices.push({
          key: ck, classId: c.classId, source: def.name, label: ch.label, count: ch.count, options, selected,
        });
        spellIds.push(...selected.slice(0, ch.count));
        hasChoice = true;
      }

      if (spellIds.length === 0 && !hasChoice) continue;
      groups.push({
        classId: c.classId,
        source: def.name,
        ability,
        kind: def.kind,
        spellIds: [...new Set(spellIds)].filter((id) => SPELL_MAP[id]),
        note: def.note,
      });
    }
  }

  return { groups, spellChoices, landChoices };
}
