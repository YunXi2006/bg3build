// 武僧四象之道「元素修行」，以 bg3.wiki 遊戲內資料為準
// 元素修行不是法術（不受法術反制、法術狙擊手影響），但為了沿用法術的顯示與 DPR 計算，以 SpellDef 表示；
// level = 對應的法術環位（用於排序與固定施放環位），classes 為空所以不會出現在任何職業的法術表

import type { SpellDef } from '../types';

const D = (s: Omit<SpellDef, 'classes' | 'action'>): SpellDef => ({ ...s, classes: [], action: 'action' });

export const DISCIPLINES: SpellDef[] = [
  // ---- 3 級可選 ----
  D({
    id: 'blade-of-rime', name: '冰霜之刃', nameEn: 'Blade of Rime', level: 1, school: '咒法', kiCost: 2,
    concentration: false, attack: 'ranged', damage: { dice: '1d10', type: '穿刺' },
    bonusSave: { dice: '2d6', type: '冷凍', save: 'DEX' },
    desc: '射出冰刃（遠程攻擊 1d10 穿刺），不論命中與否都爆炸，周圍 2 公尺 2d6 冷凍（敏捷豁免成功則無傷），留下冰面。',
  }),
  D({
    id: 'chill-of-the-mountain', name: '山岳之寒', nameEn: 'Chill of the Mountain', level: 1, school: '塑能', kiCost: 1,
    concentration: false, attack: 'ranged', damage: { dice: '1d10', type: '冷凍' }, improved: { dice: '2d10' },
    desc: '寒冷射線，命中後目標移動速度 −3 公尺。',
  }),
  D({
    id: 'fangs-of-the-fire-snake', name: '火蛇之牙', nameEn: 'Fangs of the Fire Snake', level: 1, school: '塑能', kiCost: 1,
    concentration: false, attack: 'none',
    desc: '6 公尺徒手攻擊，命中額外 1d10 火焰；本回合之後的近戰命中再 +1d4 火焰。（依徒手攻擊計算，未列入法術 DPR）',
  }),
  D({
    id: 'fist-of-four-thunders', name: '四雷之拳', nameEn: 'Fist of Four Thunders', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'STR', halfOnSave: true, damage: { dice: '2d8', type: '雷鳴' },
    desc: '雷鳴衝擊波（同雷鳴波），豁免失敗者被擊退。',
  }),
  D({
    id: 'fist-of-unbroken-air', name: '不斷氣拳', nameEn: 'Fist of Unbroken Air', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'STR', halfOnSave: true, damage: { dice: '3d10', type: '鈍擊' },
    improved: { dice: '4d10' },
    desc: '氣流重擊，豁免失敗者被推開 6 公尺並倒地。',
  }),
  D({
    id: 'rush-of-the-gale-spirits', name: '疾風之靈', nameEn: 'Rush of the Gale Spirits', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'STR',
    desc: '強風推開範圍內的生物並使其失衡，吹散雲霧（同陣風術）。',
  }),
  D({
    id: 'shaping-of-the-ice', name: '塑冰', nameEn: 'Shaping of the Ice', level: 1, school: '咒法',
    concentration: false, attack: 'none',
    desc: '造出可攀爬的冰塊。',
  }),
  D({
    id: 'sphere-of-elemental-balance', name: '元素平衡之球', nameEn: 'Sphere of Elemental Balance', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'ranged', damage: { dice: '3d8', type: '雷鳴' },
    desc: '投擲元素球：雷鳴 3d8，或強酸、冷凍、火焰、閃電、毒素 2d8，並留下對應表面（同繽紛寶珠）。',
  }),
  D({
    id: 'sweeping-cinder-strike', name: '橫掃燼擊', nameEn: 'Sweeping Cinder Strike', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'DEX', halfOnSave: true, damage: { dice: '3d6', type: '火焰' },
    improved: { dice: '4d6' },
    desc: '扇形火焰（同燃燒之手）。',
  }),
  D({
    id: 'touch-of-the-storm', name: '風暴之觸', nameEn: 'Touch of the Storm', level: 1, school: '塑能', kiCost: 1,
    concentration: false, attack: 'melee', damage: { dice: '1d10', type: '閃電' }, improved: { dice: '2d10' },
    desc: '電擊目標使其無法反應，對穿金屬護甲者具優勢（同電爪）。',
  }),
  D({
    id: 'water-whip', name: '水之鞭', nameEn: 'Water Whip', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'DEX', halfOnSave: true, damage: { dice: '3d10', type: '鈍擊' },
    improved: { dice: '4d10' },
    desc: '水鞭抽擊，可選擇擊倒或拉近 9 公尺。豁免 DC 以力量或敏捷較高者計算。',
  }),
  // ---- 6 級起可選 ----
  D({
    id: 'clench-of-the-north-wind', name: '北風之握', nameEn: 'Clench of the North Wind', level: 2, school: '惑控', kiCost: 3,
    concentration: true, attack: 'save', save: 'WIS',
    desc: '定身一個類人生物，3 公尺內攻擊必定爆擊（同人類定身術）。',
  }),
  D({
    id: 'embrace-of-the-inferno', name: '煉獄之擁', nameEn: 'Embrace of the Inferno', level: 2, school: '塑能', kiCost: 3,
    concentration: false, attack: 'ranged', damage: { dice: '2d6', type: '火焰' }, rays: 3, improved: { rays: 4 },
    desc: '射出 3 道火焰射線，各自攻擊（同灼熱射線）。',
  }),
  D({
    id: 'gong-of-the-summit', name: '巔峰之鑼', nameEn: 'Gong of the Summit', level: 2, school: '塑能', kiCost: 3,
    concentration: false, attack: 'save', save: 'CON', halfOnSave: true, damage: { dice: '3d8', type: '雷鳴' },
    improved: { dice: '4d8' },
    desc: '震耳音爆重創範圍內的生物，無機生物豁免具劣勢（同粉碎音波）。',
  }),
  // ---- 11 級起可選 ----
  D({
    id: 'flames-of-the-phoenix', name: '鳳凰之焰', nameEn: 'Flames of the Phoenix', level: 3, school: '塑能', kiCost: 4,
    concentration: false, attack: 'save', save: 'DEX', halfOnSave: true, damage: { dice: '8d6', type: '火焰' },
    desc: '爆裂火球重創大範圍（同火球術）。',
  }),
  D({
    id: 'mist-stance', name: '霧之架勢', nameEn: 'Mist Stance', level: 3, school: '變化', kiCost: 4,
    concentration: true, attack: 'none',
    desc: '化為霧氣，力量、敏捷、體質豁免具優勢（同氣化形體）。',
  }),
  D({
    id: 'ride-the-wind', name: '御風', nameEn: 'Ride the Wind', level: 3, school: '變化', kiCost: 4,
    concentration: true, attack: 'none',
    desc: '獲得飛行能力（同飛行術）。',
  }),
];

export const DISCIPLINES_BY_TIER = {
  3: DISCIPLINES.filter((d) => d.level === 1).map((d) => d.id),
  6: DISCIPLINES.filter((d) => d.level <= 2).map((d) => d.id),
  11: DISCIPLINES.map((d) => d.id),
};
