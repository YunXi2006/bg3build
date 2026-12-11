// 法術位成長表（BG3 上限 12 級、最高 6 環）
// 索引：[角色等級-1][法術環數-1] = 法術位數量

/** 全施法者：吟遊詩人、牧師、德魯伊、術士、法師 */
export const FULL_CASTER_SLOTS: number[][] = [
  [2, 0, 0, 0, 0, 0], // 1
  [3, 0, 0, 0, 0, 0], // 2
  [4, 2, 0, 0, 0, 0], // 3
  [4, 3, 0, 0, 0, 0], // 4
  [4, 3, 2, 0, 0, 0], // 5
  [4, 3, 3, 0, 0, 0], // 6
  [4, 3, 3, 1, 0, 0], // 7
  [4, 3, 3, 2, 0, 0], // 8
  [4, 3, 3, 3, 1, 0], // 9
  [4, 3, 3, 3, 2, 0], // 10
  [4, 3, 3, 3, 2, 1], // 11
  [4, 3, 3, 3, 2, 1], // 12
];

/** 半施法者：聖騎士、遊俠 */
export const HALF_CASTER_SLOTS: number[][] = [
  [0, 0, 0, 0, 0, 0], // 1
  [2, 0, 0, 0, 0, 0], // 2
  [3, 0, 0, 0, 0, 0], // 3
  [3, 0, 0, 0, 0, 0], // 4
  [4, 2, 0, 0, 0, 0], // 5
  [4, 2, 0, 0, 0, 0], // 6
  [4, 3, 0, 0, 0, 0], // 7
  [4, 3, 0, 0, 0, 0], // 8
  [4, 3, 2, 0, 0, 0], // 9
  [4, 3, 2, 0, 0, 0], // 10
  [4, 3, 3, 0, 0, 0], // 11
  [4, 3, 3, 0, 0, 0], // 12
];

/** 三分之一施法者：奧法騎士（戰士）、詭術師（遊蕩者），從 3 級開始 */
export const THIRD_CASTER_SLOTS: number[][] = [
  [0, 0, 0, 0, 0, 0], // 1
  [0, 0, 0, 0, 0, 0], // 2
  [2, 0, 0, 0, 0, 0], // 3
  [3, 0, 0, 0, 0, 0], // 4
  [3, 0, 0, 0, 0, 0], // 5
  [3, 0, 0, 0, 0, 0], // 6
  [4, 2, 0, 0, 0, 0], // 7
  [4, 2, 0, 0, 0, 0], // 8
  [4, 2, 0, 0, 0, 0], // 9
  [4, 3, 0, 0, 0, 0], // 10
  [4, 3, 0, 0, 0, 0], // 11
  [4, 3, 0, 0, 0, 0], // 12
];

/**
 * 單一施法職業時的法術位表（遊戲 Progressions 的 ActionResource(SpellSlot) 逐級累加）。
 * 和通用表不同的兩處：遊俠 12 級 3 環法術位 4 個；詭術師 10 級起 1 環 6 個、2 環 2 個
 * （bg3.wiki：在詭術師 10 級前兼職會改用一般的 4／3）
 */
export const RANGER_SLOTS: number[][] = HALF_CASTER_SLOTS.map((row, i) => (i === 11 ? [4, 3, 4, 0, 0, 0] : row));
export const ARCANE_TRICKSTER_SLOTS: number[][] = THIRD_CASTER_SLOTS.map((row, i) => (i >= 9 ? [6, 2, 0, 0, 0, 0] : row));

/** 多職業施法者等級的係數（遊戲 ClassDescriptions 的 MulticlassSpellcasterModifier） */
export const MULTICLASS_CASTER_MODIFIER = { full: 1, half: 0.5, third: 0.34 } as const;

/** 魔導士的魔契施法：少量法術位、全部同環、短休回復 */
export const PACT_MAGIC: { slots: number; slotLevel: number }[] = [
  { slots: 1, slotLevel: 1 }, // 1
  { slots: 2, slotLevel: 1 }, // 2
  { slots: 2, slotLevel: 2 }, // 3
  { slots: 2, slotLevel: 2 }, // 4
  { slots: 2, slotLevel: 3 }, // 5
  { slots: 2, slotLevel: 3 }, // 6
  { slots: 2, slotLevel: 4 }, // 7
  { slots: 2, slotLevel: 4 }, // 8
  { slots: 2, slotLevel: 5 }, // 9
  { slots: 2, slotLevel: 5 }, // 10
  { slots: 3, slotLevel: 5 }, // 11
  { slots: 3, slotLevel: 5 }, // 12
];
