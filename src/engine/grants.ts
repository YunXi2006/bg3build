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
import { effectiveCasterType, maxSpellLevelFor, type ClassLevelEntry } from './spellRules';

export interface GrantedSpellGroup {
  classId: string;
  source: string;
  ability: AbilityKey;
  /** always = 常備（不佔名額）；expanded = 加入可選法術表 */
  kind: 'always' | 'expanded';
  spellIds: string[];
  note?: string;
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
  const { minLevel, maxLevel, excludeClass } = choice.pool;
  const max = maxLevel === 'class' ? maxSpellLevelFor(effectiveCasterType(c), c.level) : maxLevel;
  return SPELLS.filter(
    (s) =>
      s.level >= minLevel &&
      s.level <= max &&
      (!excludeClass || !s.classes.includes(excludeClass)),
  ).map((s) => s.id);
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
