// 武僧四象宗「元素修行」，以 bg3.wiki 遊戲內資料為準
// 元素修行不是法術（不受法術反制、法術狙擊影響），但為了沿用法術的顯示與 DPR 計算，以 SpellDef 表示；
// level = 對應的法術環數（用於排序與固定施放環數），classes 為空所以不會出現在任何職業的法術表

import type { SpellDef } from '../types';

const D = (s: Omit<SpellDef, 'classes' | 'action'>): SpellDef => ({ ...s, classes: [], action: 'action' });

export const DISCIPLINES: SpellDef[] = [
  // ---- 3 級可選 ----
  D({
    id: 'blade-of-rime', name: '白霜之刃', nameEn: 'Blade of Rime', level: 1, school: '咒法', kiCost: 2,
    concentration: false, attack: 'ranged', damage: { dice: '1d10', type: '穿刺' },
    bonusSave: { dice: '2d6', type: '寒冷', save: 'DEX' },
    desc: '射出冰刃（遠端攻擊 1d10 穿刺），不論命中與否都爆炸，周圍 2 公尺 2d6 寒冷（敏捷豁免檢定成功則無傷），留下冰面。',
  }),
  D({
    id: 'chill-of-the-mountain', name: '高山酷寒', nameEn: 'Chill of the Mountain', level: 1, school: '塑能', kiCost: 1,
    concentration: false, attack: 'ranged', damage: { dice: '1d10', type: '寒冷' }, improved: { dice: '2d10' },
    desc: '寒冷射線，命中後目標移動速度 −3 公尺。',
  }),
  D({
    id: 'fangs-of-the-fire-snake', name: '火蛇利牙', nameEn: 'Fangs of the Fire Snake', level: 1, school: '塑能', kiCost: 1,
    concentration: false, attack: 'none',
    desc: '6 公尺徒手攻擊，命中額外 1d10 火焰；本回合之後的近戰命中再 +1d4 火焰。（DPR 在武器模式選徒手打擊後開啟）',
  }),
  D({
    id: 'fist-of-four-thunders', name: '四雷拳', nameEn: 'Fist of Four Thunders', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'STR', halfOnSave: true, damage: { dice: '2d8', type: '雷鳴' },
    desc: '雷鳴衝擊波（同雷鳴波），豁免檢定失敗者被擊退。',
  }),
  D({
    id: 'fist-of-unbroken-air', name: '凝氣剛拳', nameEn: 'Fist of Unbroken Air', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'STR', halfOnSave: true, damage: { dice: '3d10', type: '鈍擊' },
    improved: { dice: '4d10' },
    desc: '氣流重擊，豁免檢定失敗者被推開 6 公尺並倒伏。',
  }),
  D({
    id: 'rush-of-the-gale-spirits', name: '風捲殘雲', nameEn: 'Rush of the Gale Spirits', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'STR',
    desc: '強風推開範圍內的生物並使其失衡，吹散雲霧（同造風術）。',
  }),
  D({
    id: 'shaping-of-the-ice', name: '塑冰術', nameEn: 'Shaping of the Ice', level: 1, school: '咒法', kiCost: 1,
    concentration: false, attack: 'none',
    desc: '造出可攀爬的冰塊。',
  }),
  D({
    id: 'sphere-of-elemental-balance', name: '元素平衡球', nameEn: 'Sphere of Elemental Balance', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'ranged', damage: { dice: '3d8', type: '雷鳴' },
    desc: '投擲元素球：雷鳴 3d8，或強酸、寒冷、火焰、閃電、毒素 2d8，並留下對應表面（同繁綵球）。',
  }),
  D({
    id: 'sweeping-cinder-strike', name: '飛炎擊', nameEn: 'Sweeping Cinder Strike', level: 1, school: '塑能', kiCost: 2,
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
    id: 'water-whip', name: '清流鞭', nameEn: 'Water Whip', level: 1, school: '塑能', kiCost: 2,
    concentration: false, attack: 'save', save: 'DEX', halfOnSave: true, damage: { dice: '3d10', type: '鈍擊' },
    improved: { dice: '4d10' },
    desc: '水鞭抽擊，可選擇擊倒或拉近 9 公尺。豁免檢定 DC 以力量或敏捷較高者計算。',
  }),
  // ---- 6 級起可選 ----
  D({
    id: 'clench-of-the-north-wind', name: '北風之握', nameEn: 'Clench of the North Wind', level: 2, school: '惑控', kiCost: 3,
    concentration: true, attack: 'save', save: 'WIS',
    desc: '定身一個類人生物，3 公尺內攻擊必定致命一擊（同人類定身術）。',
  }),
  D({
    id: 'embrace-of-the-inferno', name: '地獄之擁', nameEn: 'Embrace of the Inferno', level: 2, school: '塑能', kiCost: 3,
    concentration: false, attack: 'ranged', damage: { dice: '2d6', type: '火焰' }, rays: 3, improved: { rays: 4 },
    desc: '射出 3 道火焰射線，各自攻擊（同灼熱射線）。',
  }),
  D({
    id: 'gong-of-the-summit', name: '震峰拳', nameEn: 'Gong of the Summit', level: 2, school: '塑能', kiCost: 3,
    concentration: false, attack: 'save', save: 'CON', halfOnSave: true, damage: { dice: '3d8', type: '雷鳴' },
    improved: { dice: '4d8' },
    desc: '震耳音爆重創範圍內的生物，無機生物豁免檢定具劣勢（同粉碎音波）。',
  }),
  // ---- 11 級起可選 ----
  D({
    id: 'flames-of-the-phoenix', name: '鳳凰烈焰', nameEn: 'Flames of the Phoenix', level: 3, school: '塑能', kiCost: 4,
    concentration: false, attack: 'save', save: 'DEX', halfOnSave: true, damage: { dice: '8d6', type: '火焰' },
    desc: '爆裂火球重創大範圍（同火球術）。',
  }),
  D({
    id: 'mist-stance', name: '雲霧勢', nameEn: 'Mist Stance', level: 3, school: '變化', kiCost: 4,
    concentration: true, attack: 'none',
    desc: '化為霧氣，力量、敏捷、體質豁免檢定具優勢（同氣化形體）。',
  }),
  D({
    id: 'ride-the-wind', name: '攀雲步', nameEn: 'Ride the Wind', level: 3, school: '變化', kiCost: 4,
    concentration: true, attack: 'none',
    desc: '獲得飛行能力（同飛行術）。',
  }),
];

export const DISCIPLINES_BY_TIER = {
  3: DISCIPLINES.filter((d) => d.level === 1).map((d) => d.id),
  6: DISCIPLINES.filter((d) => d.level <= 2).map((d) => d.id),
  11: DISCIPLINES.map((d) => d.id),
};
