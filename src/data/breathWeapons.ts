// 龍裔吐息武器（以 bg3.wiki 遊戲內資料為準）。不是法術，但用 SpellDef 表示以沿用 DPR 計算
// 2d6，角色 6 級 3d6、11 級 4d6；DC = 8 + 擅長 + 體質；成功半傷；動作，每短休一次

import type { AbilityKey, SpellDef } from '../types';

const SAVE_NAME: Record<string, string> = { DEX: '敏捷', CON: '體質' };

const breath = (
  id: string, name: string, nameEn: string, type: string, shape: '直線' | '錐形', save: AbilityKey,
): SpellDef => ({
  id, name, nameEn, level: 1, school: '塑能', action: 'action', concentration: false,
  attack: 'save', save, halfOnSave: true, damage: { dice: '2d6', type }, classes: [], tag: '吐息',
  desc: `向${shape} 5 公尺範圍噴出${type}吐息（${SAVE_NAME[save]}豁免檢定，成功半傷）。2d6，角色 6 級 3d6、11 級 4d6；每短休一次。`,
});

export const BREATH_WEAPONS: SpellDef[] = [
  breath('breath-acid', '強酸吐息', 'Acid Breath', '強酸', '直線', 'DEX'),
  breath('breath-lightning', '閃電吐息', 'Lightning Breath', '閃電', '直線', 'DEX'),
  breath('breath-fire-line', '火焰吐息（直線）', 'Fire Breath (Line)', '火焰', '直線', 'DEX'),
  breath('breath-fire-cone', '火焰吐息（錐形）', 'Fire Breath (Cone)', '火焰', '錐形', 'DEX'),
  breath('breath-poison', '毒性吐息', 'Poison Breath', '毒素', '錐形', 'CON'),
  breath('breath-frost', '霜凍吐息', 'Frost Breath', '寒冷', '錐形', 'CON'),
];

/** 龍裔亞種 → 吐息 */
export const DRAGONBORN_BREATH: Record<string, string> = {
  'black-dragonborn': 'breath-acid',
  'blue-dragonborn': 'breath-lightning',
  'brass-dragonborn': 'breath-fire-line',
  'bronze-dragonborn': 'breath-lightning',
  'copper-dragonborn': 'breath-acid',
  'gold-dragonborn': 'breath-fire-cone',
  'green-dragonborn': 'breath-poison',
  'red-dragonborn': 'breath-fire-cone',
  'silver-dragonborn': 'breath-frost',
  'white-dragonborn': 'breath-frost',
};

/** 吐息傷害骰依角色總等級 */
export const breathDice = (characterLevel: number) =>
  characterLevel >= 11 ? '4d6' : characterLevel >= 6 ? '3d6' : '2d6';
