// 荒野形態（遊戲 Character.txt 的 *_Wildshape 系列、Spell_Target 的形態攻擊、Levelmaps/LevelMapValues.lsx）
// 名稱取自遊戲繁體中文本地化。
import type { DamageType } from '../engine/defence';

export interface WildShapeAttack {
  name: string;
  nameEn: string;
  /** 基礎傷害骰（不含屬性調整值與升級加骰） */
  dice: string;
  type: DamageType;
  /** 德魯伊 4／8／12 級的加骰（遊戲 LevelMapValue WildShapeDamageLow／Medium） */
  scaling?: 'low' | 'medium';
  /** 同一次命中另外的傷害（各自是獨立的傷害段，酒館毆鬥者每段都加） */
  extra?: { dice: string; type: DamageType }[];
  /** 固定傷害（土元素執政官雷地拳的 5），取代屬性調整值以外的部分 */
  flat?: number;
  /** 元素執政官手持的武器：+3 附魔、以武器攻擊檢定，酒館毆鬥者不適用 */
  weapon?: { bonus: number; finesse?: boolean };
  note?: string;
}

export interface WildShapeForm {
  id: string;
  name: string;
  nameEn: string;
  /** 解鎖的德魯伊等級 */
  level: number;
  /** 只有月亮結社能變 */
  moon?: boolean;
  /** 元素執政官每次消耗 2 次荒野形態 */
  charges?: number;
  str: number;
  dex: number;
  con: number;
  /** 遊戲 Armor 欄位；實際 AC 再加形態的敏捷調整值 */
  baseAc: number;
  /** [德魯伊等級, 生命值]，依等級由低到高（遊戲 ClassLevelHigherOrEqualThan 判斷） */
  hp: [number, number][];
  attack: WildShapeAttack;
  /** 形態自帶的抗性（nonMagical = 只抗非魔法） */
  resist?: { types: DamageType[]; nonMagical?: boolean }[];
  immune?: DamageType[];
  note?: string;
}

const PHYS: DamageType[] = ['揮砍', '穿刺', '鈍擊'];

export const WILD_SHAPES: WildShapeForm[] = [
  {
    id: 'badger', name: '獾', nameEn: 'Badger', level: 2, str: 14, dex: 10, con: 15, baseAc: 10,
    hp: [[2, 13], [4, 17], [6, 22], [8, 29], [10, 37], [12, 48]],
    attack: { name: '啃咬', nameEn: 'Bite', dice: '2d4', type: '穿刺', scaling: 'medium' },
  },
  {
    id: 'spider', name: '巨蜘蛛', nameEn: 'Giant Spider', level: 2, str: 14, dex: 16, con: 12, baseAc: 11,
    hp: [[2, 20], [4, 26], [6, 34], [8, 44], [10, 57], [12, 74]],
    attack: {
      name: '猛毒之噬', nameEn: 'Venomous Bite', dice: '1d8', type: '穿刺', scaling: 'medium',
      note: '體質豁免 DC 13 失敗則中毒',
    },
  },
  {
    id: 'wolf', name: '恐狼', nameEn: 'Dire Wolf', level: 2, str: 17, dex: 15, con: 15, baseAc: 12,
    hp: [[2, 18], [4, 25], [6, 35], [8, 49], [10, 69], [12, 97]],
    attack: { name: '啃咬', nameEn: 'Bite', dice: '2d6', type: '穿刺', scaling: 'medium' },
    note: '群體戰術：盟友在目標旁時攻擊具優勢',
  },
  {
    id: 'bear', name: '極地熊', nameEn: 'Polar Bear', level: 2, moon: true, str: 19, dex: 10, con: 16, baseAc: 12,
    hp: [[2, 30], [4, 39], [6, 51], [8, 66], [10, 86], [12, 111]],
    attack: { name: '爪擊', nameEn: 'Claws', dice: '2d4', type: '揮砍', scaling: 'low' },
  },
  {
    id: 'rothe', name: '地底洛斯獸', nameEn: 'Deep Rothé', level: 4, str: 18, dex: 10, con: 14, baseAc: 10,
    hp: [[4, 23], [6, 28], [8, 33], [10, 40], [12, 48]],
    attack: { name: '頂撞', nameEn: 'Gore', dice: '3d4', type: '穿刺', scaling: 'medium' },
  },
  {
    id: 'panther', name: '黑豹', nameEn: 'Panther', level: 6, str: 14, dex: 15, con: 10, baseAc: 12,
    hp: [[6, 45], [8, 54], [10, 60], [12, 68]],
    attack: { name: '啃咬', nameEn: 'Bite', dice: '3d6', type: '穿刺', scaling: 'low' },
  },
  {
    id: 'owlbear', name: '梟頭熊', nameEn: 'Owlbear', level: 6, str: 20, dex: 12, con: 17, baseAc: 14,
    hp: [[6, 65], [8, 78], [10, 94], [12, 112]],
    attack: { name: '爪擊', nameEn: 'Claws', dice: '2d8', type: '揮砍', scaling: 'low' },
  },
  {
    id: 'sabre-tooth', name: '劍齒虎', nameEn: 'Sabre-Toothed Tiger', level: 8, moon: true, str: 18, dex: 13, con: 15, baseAc: 12,
    hp: [[8, 62], [10, 74], [12, 89]],
    attack: {
      name: '啃咬', nameEn: 'Bite', dice: '2d6', type: '穿刺', scaling: 'medium',
      note: '力量豁免 DC 14 失敗則倒伏',
    },
  },
  {
    id: 'dilophosaurus', name: '雙脊龍', nameEn: 'Dilophosaurus', level: 10, str: 19, dex: 13, con: 17, baseAc: 13,
    hp: [[10, 74], [12, 96]],
    attack: {
      name: '啃咬', nameEn: 'Bite', dice: '1d10', type: '穿刺', scaling: 'medium',
      extra: [{ dice: '1d8', type: '強酸' }],
    },
  },
  {
    id: 'myrmidon-air', name: '風元素執政官', nameEn: 'Air Myrmidon', level: 10, moon: true, charges: 2,
    str: 18, dex: 14, con: 14, baseAc: 16, hp: [[10, 90], [12, 108]],
    attack: {
      name: '導電鏈枷', nameEn: 'Electrified Flail', dice: '1d8', type: '鈍擊',
      extra: [{ dice: '1d8', type: '閃電' }, { dice: '1d10', type: '閃電' }],
      weapon: { bonus: 3 }, note: '體質豁免 DC 13 失敗則震懾',
    },
    resist: [{ types: PHYS, nonMagical: true }, { types: ['閃電', '雷鳴'] }], immune: ['毒素'],
  },
  {
    id: 'myrmidon-earth', name: '土元素執政官', nameEn: 'Earth Myrmidon', level: 10, moon: true, charges: 2,
    str: 18, dex: 10, con: 17, baseAc: 18, hp: [[10, 103], [12, 124]],
    attack: {
      name: '雷地拳', nameEn: 'Grounded Thunder Strike', dice: '', flat: 5, type: '鈍擊',
      extra: [{ dice: '3d10', type: '雷鳴' }],
      note: '體質豁免 DC 13 失敗則倒伏；遊戲說明寫 1d10，實際是 5 + 3d10',
    },
    resist: [{ types: PHYS, nonMagical: true }], immune: ['毒素'],
  },
  {
    id: 'myrmidon-fire', name: '火元素執政官', nameEn: 'Fire Myrmidon', level: 10, moon: true, charges: 2,
    str: 13, dex: 18, con: 15, baseAc: 14, hp: [[10, 90], [12, 108]],
    attack: {
      name: '熾熱打擊', nameEn: 'Scorching Strike', dice: '1d6', type: '揮砍',
      extra: [{ dice: '1d6', type: '火焰' }, { dice: '1d10', type: '火焰' }],
      weapon: { bonus: 3, finesse: true }, note: '體質豁免 DC 13 失敗則燃燒',
    },
    resist: [{ types: PHYS, nonMagical: true }], immune: ['火焰', '毒素'],
  },
  {
    id: 'myrmidon-water', name: '水元素執政官', nameEn: 'Water Myrmidon', level: 10, moon: true, charges: 2,
    str: 18, dex: 14, con: 16, baseAc: 16, hp: [[10, 90], [12, 108]],
    attack: {
      name: '寒冬打擊', nameEn: 'Hiemal Strike', dice: '1d8', type: '穿刺',
      extra: [{ dice: '1d6', type: '寒冷' }, { dice: '1d10', type: '寒冷' }],
      weapon: { bonus: 3 }, note: '三叉戟雙手持用（1d8）；體質豁免 DC 13 失敗則冰寒',
    },
    resist: [{ types: PHYS, nonMagical: true }, { types: ['強酸'] }], immune: ['毒素'],
  },
];

export const WILD_SHAPE_MAP: Record<string, WildShapeForm> = Object.fromEntries(WILD_SHAPES.map((f) => [f.id, f]));

/** 遊戲 LevelMapValue：依德魯伊等級 */
export function wildShapeScalingDie(kind: 'low' | 'medium' | undefined, druidLevel: number): string {
  if (!kind || druidLevel < 4) return '';
  const tier = druidLevel >= 12 ? 2 : druidLevel >= 8 ? 1 : 0;
  return (kind === 'low' ? ['1d4', '1d6', '1d8'] : ['1d6', '1d8', '1d10'])[tier];
}

export function wildShapeHp(form: WildShapeForm, druidLevel: number): number {
  let hp = form.hp[0][1];
  for (const [lv, v] of form.hp) if (druidLevel >= lv) hp = v;
  return hp;
}
