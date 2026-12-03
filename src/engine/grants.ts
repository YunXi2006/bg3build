// 子職業／本職業額外賦予的法術：常備法術、擴充法術表、以及需要玩家選擇的項目

import type { AbilityKey } from '../types';
import { CLASS_MAP } from '../data/classes';
import { SPELLS, SPELL_MAP } from '../data/spells';
import {
  SUBCLASS_SPELLS,
  LANDS,
  LAND_LEVELS,
  LAND_SPELLS,
  DRACONIC_ANCESTRIES,
  type SpellChoiceDef,
} from '../data/subclassSpells';
import { RACE_SPELLS } from '../data/raceSpells';
import { effectiveCasterType, maxSpellLevelFor, type ClassLevelEntry } from './spellRules';

/** 種族法術群組使用的 classId */
export const RACE_SOURCE = 'race';
/** 專長法術群組使用的 classId */
export const FEAT_SOURCE = 'feat';

export interface GrantedSpellGroup {
  /** 來源職業，種族法術為 RACE_SOURCE */
  classId: string;
  source: string;
  ability: AbilityKey;
  /** always = 常備（不佔名額）；expanded = 加入可選法術表 */
  kind: 'always' | 'expanded';
  spellIds: string[];
  note?: string;
  /** 不消耗法術位、固定環數施放的法術（種族法術） */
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

/** 非法術的單選項目：大地結社的大地、龍族血脈的血統 */
export interface LandChoiceState {
  key: string;
  classId: string;
  level: number;
  label: string;
  options: { id: string; name: string }[];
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

/** 魔法學徒：法術表職業與固定施法關鍵屬性 */
const MAGIC_INITIATE: Record<string, { classId: string; ability: AbilityKey; name: string }> = {
  'magic-initiate-bard': { classId: 'bard', ability: 'CHA', name: '魔法學徒：吟遊詩人' },
  'magic-initiate-cleric': { classId: 'cleric', ability: 'WIS', name: '魔法學徒：牧師' },
  'magic-initiate-druid': { classId: 'druid', ability: 'WIS', name: '魔法學徒：德魯伊' },
  'magic-initiate-sorcerer': { classId: 'sorcerer', ability: 'CHA', name: '魔法學徒：術士' },
  'magic-initiate-warlock': { classId: 'warlock', ability: 'CHA', name: '魔法學徒：魔導士' },
  'magic-initiate-wizard': { classId: 'wizard', ability: 'INT', name: '魔法學徒：法師' },
};
const RITUAL_SPELLS = ['speak-with-dead', 'find-familiar', 'longstrider', 'jump', 'disguise-self', 'speak-with-animals'];
const SNIPER_CANTRIPS = ['bone-chill', 'eldritch-blast', 'fire-bolt', 'ray-of-frost', 'shocking-grasp', 'thorn-whip'];

/**
 * 專長賦予的法術（魔法學徒、儀式施法者、法術狙擊）
 * featIds 依等級順序；spellAbility = 角色的施法關鍵屬性（法術狙擊的戲法用）
 */
export function deriveFeatGrants(
  featIds: (string | undefined)[],
  choices: Record<string, string[]>,
  spellAbility: AbilityKey,
): DerivedGrants {
  const groups: GrantedSpellGroup[] = [];
  const spellChoices: SpellChoiceState[] = [];

  featIds.forEach((featId, i) => {
    if (!featId) return;
    const at = `第 ${i + 1} 級`;
    const pick = (suffix: string, source: string, label: string, count: number, pool: SpellChoiceDef['pool']) => {
      const key = `${FEAT_SOURCE}:${i}:${featId}:${suffix}`;
      const options = poolOf({ id: suffix, level: 1, count, label, pool }, { classId: FEAT_SOURCE, level: 1 });
      const selected = (choices[key] ?? []).filter((id) => options.includes(id));
      spellChoices.push({ key, classId: FEAT_SOURCE, source, label, count, options, selected });
      return selected.slice(0, count);
    };
    const push = (source: string, ability: AbilityKey, ids: string[], castLevels: Record<string, number>, note: string) =>
      groups.push({ classId: FEAT_SOURCE, source, ability, kind: 'always', spellIds: ids, castLevels, note });

    const mi = MAGIC_INITIATE[featId];
    if (mi) {
      const source = `${mi.name}（${at}）`;
      const cantrips = pick('cantrips', source, `${source}：戲法選 2 個`, 2,
        { anyClass: true, minLevel: 0, maxLevel: 0, onlyClass: mi.classId });
      const spell = pick('spell', source, `${source}：1 環法術選 1 個（每長休一次）`, 1,
        { anyClass: true, minLevel: 1, maxLevel: 1, onlyClass: mi.classId });
      push(source, mi.ability, [...cantrips, ...spell], Object.fromEntries(spell.map((id) => [id, 1])),
        '1 環法術每長休施放一次，不消耗法術位。');
    } else if (featId === 'ritual-caster') {
      const source = `儀式施法者（${at}）`;
      const spells = pick('rituals', source, `${source}：儀式法術選 2 個`, 2, RITUAL_SPELLS);
      push(source, 'INT', spells, Object.fromEntries(spells.map((id) => [id, SPELL_MAP[id]?.level ?? 1])),
        '以儀式施放，不消耗法術位。');
    } else if (featId === 'spell-sniper') {
      const source = `法術狙擊（${at}）`;
      const cantrip = pick('cantrip', source, `${source}：攻擊戲法選 1 個`, 1, SNIPER_CANTRIPS);
      push(source, spellAbility, cantrip, {}, '法術攻擊的致命一擊門檻 −1（可疊加）。');
    }
  });

  return { groups, spellChoices, landChoices: [] };
}

/** 種族／亞種的法術，以角色總等級解鎖 */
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
      const castLevels: Record<string, number> = {};
      let hasChoice = false;

      if (def.lands) {
        for (const lv of LAND_LEVELS) {
          if (lv > c.level) continue;
          const ck = `${c.classId}:land${lv}`;
          const sel = choices[ck]?.[0];
          const valid = LANDS.some((l) => l.id === sel) ? sel : undefined;
          landChoices.push({ key: ck, classId: c.classId, level: lv, label: `${lv} 級大地`, options: LANDS, selected: valid });
          hasChoice = true;
          if (valid) spellIds.push(...LAND_SPELLS[valid][lv]);
        }
      }

      if (def.ancestry) {
        const ck = `${c.classId}:ancestry`;
        const anc = DRACONIC_ANCESTRIES.find((a) => a.id === choices[ck]?.[0]);
        landChoices.push({ key: ck, classId: c.classId, level: 1, label: '龍族血統', options: DRACONIC_ANCESTRIES, selected: anc?.id });
        hasChoice = true;
        if (anc) spellIds.push(anc.spell);
      }

      for (const ch of def.choices ?? []) {
        if (ch.level > c.level) continue;
        const ck = `${c.classId}:${ch.id}`;
        // 同一來源已取得（固定給予或前面的選擇）的不能再選一次，如元素修行不可重複
        const options = poolOf(ch, c).filter((id) => !spellIds.includes(id));
        const selected = (choices[ck] ?? []).filter((id) => options.includes(id));
        spellChoices.push({
          key: ck, classId: c.classId, source: def.name, label: ch.label, count: ch.count, options, selected,
        });
        const taken = selected.slice(0, ch.count);
        spellIds.push(...taken);
        if (ch.castLevel) {
          for (const id of taken) {
            castLevels[id] = ch.castLevel === 'own' ? SPELL_MAP[id]?.level ?? 1 : ch.castLevel;
          }
        }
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
        ...(Object.keys(castLevels).length ? { castLevels } : {}),
      });
    }
  }

  return { groups, spellChoices, landChoices };
}
