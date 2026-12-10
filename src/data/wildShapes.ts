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
  // 偵查用形態放最前面，預設形態取最後一個解鎖的戰鬥形態
  {
    // 遊戲 Character.txt「Cat」：力量 3、敏捷 15、體質 10、生命值 2；爪擊只有 WildShapeDamageLow + 調整值
    id: 'cat', name: '貓', nameEn: 'Cat', level: 2, str: 3, dex: 15, con: 10, baseAc: 10,
    hp: [[2, 2]],
    attack: { name: '爪擊', nameEn: 'Claws', dice: '', type: '揮砍', scaling: 'low' },
    note: '偵查用形態；遊戲傷害至少 1 點，這裡未計入這個下限',
  },
  {
    // 遊戲 Character.txt「Raven_Dire_Wildshape」：Armor 14、生命值 11；喙啄攻擊 1d6（Target_Beak）
    id: 'raven', name: '恐鴉', nameEn: 'Dire Raven', level: 4, str: 6, dex: 14, con: 8, baseAc: 14,
    hp: [[4, 11]],
    attack: { name: '喙啄攻擊', nameEn: 'Beak Attack', dice: '1d6', type: '穿刺' },
    note: '偵查用形態，可飛行；遊戲傷害至少 1 點，這裡未計入這個下限',
  },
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
    note: '叢集戰術：盟友在目標旁時攻擊具優勢',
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

/**
 * 各形態的特殊動作（有冷卻、要特定條件或不造成傷害），只列出供參考，不計入每回合 DPR。
 * 名稱取自官方繁中語言檔；效果整理自 bg3.wiki 與遊戲資料，wiki 未寫明的傷害不列。
 */
export const WILD_SHAPE_SPECIALS: Record<string, string[]> = {
  cat: ['貓叫（動作：吸引附近生物靠近）'],
  raven: ['啄咬眼珠（動作：1d6 + 升級加骰 + 調整值穿刺傷害，使目標目盲）', '飛行'],
  badger: ['掘洞（動作：鑽入地下後在附近冒出，可能使周圍生物倒伏）'],
  spider: ['蛛網（附贈動作：區域內生物減速，可能被蛛網纏住）', '蛛形跳躍（附贈動作）'],
  wolf: [
    '暴露啃咬（動作，每短休一次：命中後，下一次在 2 公尺內對該目標的攻擊必為致命一擊）',
    '激勵咆哮（動作，每場戰鬥一次：盟友下回合多移動 3 公尺）',
  ],
  bear: ['挑釁咆哮（動作：附近敵人感知豁免失敗則被挑釁 2 回合）'],
  rothe: ['衝鋒（動作：攻擊路徑上所有敵人，可能使其倒伏）'],
  panther: [
    '猛撲（動作：跳向目標攻擊，可能使其倒伏）',
    '鎖喉撲擊（動作：目標倒伏時額外 2d6 + 力量或敏捷調整值穿刺傷害）',
    '潛行（動作，每短休一次：隱形，第一次攻擊 +1d8）',
  ],
  owlbear: [
    '粉碎躍擊（附贈動作：跳向目標，使其倒伏）',
    '裂地術（動作：周圍的生物與物件受到傷害）',
    '激怒（附贈動作：力量、體質 +2，獲得 12 點臨時生命值）',
  ],
  'sabre-tooth': [
    '鎖喉撲擊（動作：目標倒伏時額外 2d6 + 力量或敏捷調整值穿刺傷害）',
    '破甲撕裂（動作：目標 AC −2）',
    '獸性活力（被動：每回合回復生命值）',
  ],
  dilophosaurus: ['腐蝕唾液（動作：持續降低目標 AC）', '猛撲（附贈動作：跳向目標攻擊，可能使其倒伏）'],
  'myrmidon-air': [
    '狂暴漩渦（動作：區域內每回合 2d8 鈍擊傷害並沉默）',
    '隱形（動作，每短休一次）',
    '元素扭曲（附贈動作：傳送）',
  ],
  'myrmidon-earth': [
    '掘洞（附贈動作：鑽地移動，冒出時傷害附近敵人）',
    '潑濺淤泥（動作：周圍變成泥濘）',
    '點泥成金（AC +2）',
    '元素扭曲（附贈動作：傳送）',
  ],
  'myrmidon-fire': [
    '灰燼猛擊（動作：錐形火焰）',
    '元素執政官自燃（動作：自身加速）',
    '煉獄叱喝（反應：對攻擊者造成 2d10 火焰傷害）',
    '元素扭曲（附贈動作：傳送）',
  ],
  'myrmidon-water': [
    '爆裂冰柱（動作：擲出三支冰叉，落地形成冰面）',
    '治癒薄霧（動作：附近生物回復 2d8 生命值）',
    '元素扭曲（附贈動作：傳送）',
  ],
};
