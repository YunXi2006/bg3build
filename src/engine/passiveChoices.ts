// 職業與子職業的被動選擇（遊戲 Progressions 的 SelectPassives）：戰鬥風格、自然探索者、獵人的獵物、
// 防禦戰術、蜂聚叢集、野獸之心、野獸面貌、戰技。選擇存在 build.subclassChoices，key = 職業:清單等級。
// 同一種清單已選的，之後（包括其他職業的同類選擇，如戰士與聖武士的戰鬥風格）不能再選。

import { PASSIVE_OPTIONS } from '../data/classPassives';
import type { OptionChoiceState } from './classOptions';
import type { ClassLevelEntry } from './spellRules';

interface PassiveSource {
  classId: string;
  subclassId?: string;
  list: keyof typeof PASSIVE_OPTIONS;
  title: string;
  picks: { level: number; count: number }[];
  /** 只能選清單中的這些（預設全部） */
  pool?: string[];
}

const one = (...levels: number[]) => levels.map((level) => ({ level, count: 1 }));

/** 遊戲 Progressions 的 SelectPassives（12 級以內） */
const SOURCES: PassiveSource[] = [
  { classId: 'fighter', list: 'style', title: '戰鬥風格', picks: one(1) },
  { classId: 'paladin', list: 'style', title: '戰鬥風格', picks: one(2), pool: ['fs-defence', 'fs-duelling', 'fs-gwf', 'fs-protection'] },
  { classId: 'ranger', list: 'style', title: '戰鬥風格', picks: one(2), pool: ['fs-archery', 'fs-defence', 'fs-duelling', 'fs-twf'] },
  { classId: 'fighter', subclassId: 'champion', list: 'style', title: '額外戰鬥風格', picks: one(10) },
  { classId: 'bard', subclassId: 'swords', list: 'style', title: '戰鬥風格', picks: one(3), pool: ['fs-duelling', 'fs-twf'] },
  { classId: 'ranger', list: 'explorer', title: '自然探索者', picks: one(1, 6, 10) },
  { classId: 'ranger', subclassId: 'hunter', list: 'prey', title: '獵人的獵物', picks: one(3) },
  { classId: 'ranger', subclassId: 'hunter', list: 'tactics', title: '防禦戰術', picks: one(7) },
  { classId: 'ranger', subclassId: 'swarmkeeper', list: 'swarm', title: '蜂聚叢集', picks: one(3) },
  { classId: 'barbarian', subclassId: 'wildheart', list: 'heart', title: '野獸之心', picks: one(3) },
  { classId: 'barbarian', subclassId: 'wildheart', list: 'aspect', title: '野獸面貌', picks: one(6, 10) },
  {
    classId: 'fighter', subclassId: 'battle-master', list: 'man', title: '戰技',
    picks: [{ level: 3, count: 3 }, { level: 7, count: 2 }, { level: 10, count: 2 }],
  },
];

export interface DerivedPassiveChoices {
  choices: OptionChoiceState[];
  /** 已選的被動 id（classPassives 的 id） */
  passives: string[];
}

export function derivePassiveChoices(
  classLevels: ClassLevelEntry[],
  store: Record<string, string[]>,
): DerivedPassiveChoices {
  const choices: OptionChoiceState[] = [];
  const taken: string[] = [];
  for (const src of SOURCES) {
    const c = classLevels.find((x) => x.classId === src.classId);
    if (!c || (src.subclassId && c.subclassId !== src.subclassId)) continue;
    for (const p of src.picks) {
      if (p.level > c.level) continue;
      const key = `${src.classId}:${src.list}${p.level}`;
      const options = PASSIVE_OPTIONS[src.list].filter(
        (o) => (!src.pool || src.pool.includes(o.id)) && !taken.includes(o.id),
      );
      const selected = (store[key] ?? []).filter((id) => options.some((o) => o.id === id));
      choices.push({
        key, classId: src.classId, label: `${src.title}（${p.level} 級）：選 ${p.count} 個`, count: p.count, options, selected,
      });
      taken.push(...selected.slice(0, p.count));
    }
  }
  return { choices, passives: taken };
}

/** 被動 id → 名稱 */
export function passiveName(id: string): string {
  for (const list of Object.values(PASSIVE_OPTIONS)) {
    const o = list.find((x) => x.id === id);
    if (o) return o.name;
  }
  return id;
}
