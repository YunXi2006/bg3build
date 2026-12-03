// 魔能祈喚與超魔的選擇（依職業等級逐級解鎖，與遊戲相同：已選的不能在之後的等級再選一次）

import {
  INVOCATIONS,
  INVOCATION_PICKS,
  METAMAGIC,
  METAMAGIC_PICKS,
  type ClassOptionDef,
} from '../data/classOptions';
import { SPELL_MAP } from '../data/spells';
import type { GrantedSpellGroup } from './grants';
import type { ClassLevelEntry } from './spellRules';

export interface OptionChoiceState {
  /** 存在 build.subclassChoices 的 key */
  key: string;
  classId: string;
  label: string;
  count: number;
  options: ClassOptionDef[];
  selected: string[];
}

export interface DerivedClassOptions {
  choices: OptionChoiceState[];
  invocations: string[];
  metamagic: string[];
  group?: GrantedSpellGroup;
}

function pickRounds(
  classId: string,
  classLevel: number,
  prefix: string,
  title: string,
  picks: { level: number; count: number }[],
  defs: ClassOptionDef[],
  store: Record<string, string[]>,
) {
  const choices: OptionChoiceState[] = [];
  const taken: string[] = [];
  for (const p of picks) {
    if (p.level > classLevel) continue;
    const key = `${classId}:${prefix}${p.level}`;
    const options = defs.filter((d) => d.level <= p.level && !taken.includes(d.id));
    const selected = (store[key] ?? []).filter((id) => options.some((o) => o.id === id));
    choices.push({ key, classId, label: `${title}（${p.level} 級）：選 ${p.count} 個`, count: p.count, options, selected });
    taken.push(...selected.slice(0, p.count));
  }
  return { choices, taken };
}

export function deriveClassOptions(
  classLevels: ClassLevelEntry[],
  store: Record<string, string[]>,
): DerivedClassOptions {
  const warlock = classLevels.find((c) => c.classId === 'warlock');
  const sorcerer = classLevels.find((c) => c.classId === 'sorcerer');
  const inv = warlock
    ? pickRounds('warlock', warlock.level, 'inv', '魔能祈喚', INVOCATION_PICKS, INVOCATIONS, store)
    : { choices: [], taken: [] };
  const meta = sorcerer
    ? pickRounds('sorcerer', sorcerer.level, 'meta', '超魔', METAMAGIC_PICKS, METAMAGIC, store)
    : { choices: [], taken: [] };

  // 魔能祈喚給予的法術
  const spellIds: string[] = [];
  const castLevels: Record<string, number> = {};
  for (const id of inv.taken) {
    const def = INVOCATIONS.find((d) => d.id === id);
    for (const sid of def?.spells ?? []) {
      if (!SPELL_MAP[sid]) continue;
      spellIds.push(sid);
      if (def!.cast === 'free') castLevels[sid] = SPELL_MAP[sid].level;
    }
  }
  const group: GrantedSpellGroup | undefined =
    spellIds.length > 0
      ? {
          classId: 'warlock',
          source: '魔能祈喚',
          ability: 'CHA',
          kind: 'always',
          spellIds,
          ...(Object.keys(castLevels).length ? { castLevels } : {}),
          note: [
            Object.keys(castLevels).length
              ? `${Object.keys(castLevels).map((s) => SPELL_MAP[s].name).join('、')}不消耗法術位`
              : '',
            spellIds.some((s) => !(s in castLevels))
              ? `${spellIds.filter((s) => !(s in castLevels)).map((s) => SPELL_MAP[s].name).join('、')}以魔導士法術位施放`
              : '',
          ].filter(Boolean).join('；') + '。',
        }
      : undefined;

  return { choices: [...inv.choices, ...meta.choices], invocations: inv.taken, metamagic: meta.taken, group };
}
