// 子職業（與少數本職業）額外賦予的法術，以 bg3.wiki 遊戲內資料為準
// key：'classId'（本職業）或 'classId:subclassId'（子職業 id 只在職業內唯一）

import type { AbilityKey } from '../types';
import { DISCIPLINES_BY_TIER } from './disciplines';

export interface SpellGrantStep {
  /** 職業等級 */
  level: number;
  spells: string[];
}

export interface SpellChoiceDef {
  id: string;
  level: number;
  count: number;
  label: string;
  /** 選中的法術固定以此環數施放、不消耗法術位（如玄奧秘法）；'own' = 用法術本身的環數 */
  castLevel?: number | 'own';
  /** 固定清單，或任何職業的法術（maxLevel 'class' = 該職業目前可習得的最高環數） */
  pool:
    | string[]
    | {
        anyClass: true;
        minLevel: number;
        maxLevel: number | 'class';
        excludeClass?: string;
        /** 只限某職業的法術表 */
        onlyClass?: string;
      };
}

export interface SubclassSpellDef {
  name: string;
  /** always = 常備（不佔名額）；expanded = 加入可選法術表（魔導士宗主） */
  kind: 'always' | 'expanded';
  grants: SpellGrantStep[];
  choices?: SpellChoiceDef[];
  /** 大地結社：3／5／7／9 級各選一種大地 */
  lands?: boolean;
  /** 龍族血脈：1 級選擇龍族血統 */
  ancestry?: boolean;
  /** 非施法職業施放時使用的屬性 */
  ability?: AbilityKey;
  note?: string;
}

const g = (level: number, ...spells: string[]): SpellGrantStep => ({ level, spells });

export const SUBCLASS_SPELLS: Record<string, SubclassSpellDef> = {
  /* ---------- 牧師：領域法術（常備）---------- */
  'cleric:life': {
    name: '生命領域', kind: 'always',
    grants: [g(1, 'bless', 'cure-wounds'), g(3, 'aid', 'lesser-restoration'), g(5, 'revivify', 'beacon-of-hope'), g(7, 'guardian-of-faith', 'death-ward'), g(9, 'greater-restoration', 'mass-cure-wounds')],
  },
  'cleric:light': {
    name: '光明領域', kind: 'always',
    grants: [g(1, 'light', 'burning-hands', 'faerie-fire'), g(3, 'flaming-sphere', 'scorching-ray'), g(5, 'daylight', 'fireball'), g(7, 'guardian-of-faith', 'wall-of-fire'), g(9, 'destructive-wave', 'flame-strike')],
  },
  'cleric:trickery': {
    name: '詭術領域', kind: 'always',
    grants: [g(1, 'charm-person', 'disguise-self'), g(3, 'mirror-image', 'pass-without-trace'), g(5, 'bestow-curse', 'fear'), g(7, 'dimension-door', 'polymorph'), g(9, 'dominate-person', 'seeming')],
  },
  'cleric:knowledge': {
    name: '知識領域', kind: 'always',
    grants: [g(1, 'command', 'sleep'), g(3, 'calm-emotions', 'hold-person'), g(5, 'slow', 'speak-with-dead'), g(7, 'confusion', 'otilukes-resilient-sphere'), g(9, 'dominate-person', 'telekinesis')],
  },
  'cleric:nature': {
    name: '自然領域', kind: 'always',
    grants: [g(1, 'speak-with-animals', 'animal-friendship'), g(3, 'barkskin', 'spike-growth'), g(5, 'plant-growth', 'sleet-storm'), g(7, 'dominate-beast', 'grasping-vine'), g(9, 'insect-plague', 'wall-of-stone')],
  },
  'cleric:tempest': {
    name: '風暴領域', kind: 'always',
    grants: [g(1, 'thunderwave', 'fog-cloud'), g(3, 'gust-of-wind', 'shatter'), g(5, 'call-lightning', 'sleet-storm'), g(7, 'freedom-of-movement', 'ice-storm'), g(9, 'destructive-wave', 'insect-plague')],
  },
  'cleric:war': {
    name: '戰爭領域', kind: 'always',
    grants: [g(1, 'divine-favour', 'shield-of-faith'), g(3, 'magic-weapon', 'spiritual-weapon'), g(5, 'spirit-guardians', 'crusaders-mantle'), g(7, 'freedom-of-movement', 'stoneskin'), g(9, 'flame-strike', 'hold-monster')],
  },
  'cleric:death': {
    name: '死亡領域', kind: 'always',
    grants: [g(1, 'false-life', 'ray-of-sickness'), g(3, 'blindness', 'ray-of-enfeeblement'), g(5, 'animate-dead', 'vampiric-touch'), g(7, 'blight', 'death-ward'), g(9, 'cloudkill', 'contagion')],
    choices: [{ id: 'death-cantrip', level: 1, count: 1, label: '死亡領域戲法', pool: ['bone-chill', 'bursting-sinew', 'toll-the-dead'] }],
  },

  /* ---------- 聖騎士：誓言法術（常備）---------- */
  'paladin:devotion': {
    name: '奉獻之誓', kind: 'always',
    grants: [g(3, 'protection-from-evil-and-good', 'sanctuary'), g(5, 'lesser-restoration', 'silence'), g(9, 'remove-curse', 'beacon-of-hope')],
  },
  'paladin:ancients': {
    name: '古賢之誓', kind: 'always',
    grants: [g(3, 'speak-with-animals', 'ensnaring-strike'), g(5, 'misty-step', 'moonbeam'), g(9, 'protection-from-energy', 'plant-growth')],
  },
  'paladin:vengeance': {
    name: '復仇之誓', kind: 'always',
    grants: [g(3, 'bane', 'hunters-mark'), g(5, 'misty-step', 'hold-person'), g(9, 'haste', 'protection-from-energy')],
  },
  'paladin:oathbreaker': {
    name: '棄誓者', kind: 'always',
    grants: [g(3, 'hellish-rebuke', 'inflict-wounds'), g(5, 'crown-of-madness', 'darkness'), g(9, 'bestow-curse', 'animate-dead')],
  },
  'paladin:crown': {
    name: '王冠之誓', kind: 'always',
    grants: [g(3, 'command', 'compelled-duel'), g(5, 'warding-bond', 'spiritual-weapon'), g(9, 'spirit-guardians', 'crusaders-mantle')],
  },

  /* ---------- 德魯伊：結社法術（常備）---------- */
  'druid:land': {
    name: '大地結社', kind: 'always', grants: [], lands: true,
    note: '3／5／7／9 級各選一種大地（可重複），獲得該大地的結社法術。',
  },
  'druid:spores': {
    name: '孢子結社', kind: 'always',
    grants: [g(2, 'bone-chill'), g(3, 'blindness', 'detect-thoughts'), g(5, 'animate-dead', 'gaseous-form'), g(7, 'blight', 'confusion'), g(9, 'cloudkill', 'contagion')],
  },
  'druid:stars': {
    name: '星辰結社', kind: 'always',
    grants: [g(2, 'guidance', 'guiding-bolt')],
    note: '星圖可免法術位施放曳光彈（2 級 2 次、5 級 3 次、9 級 4 次，長休回復）。',
  },

  /* ---------- 魔導士：玄奧秘法（11 級）---------- */
  warlock: {
    name: '玄奧秘法', kind: 'always', grants: [],
    choices: [{
      id: 'arcanum', level: 11, count: 1, castLevel: 6,
      label: '玄奧秘法：選 1 個 6 環法術（每長休一次）',
      pool: ['arcane-gate', 'circle-of-death', 'create-undead', 'eyebite', 'flesh-to-stone'],
    }],
    note: '每長休施放一次，以 6 環施放、不消耗法術位。',
  },

  /* ---------- 魔導士：宗主擴充法術表 ---------- */
  'warlock:fiend': {
    name: '魔族宗主', kind: 'expanded',
    grants: [g(1, 'burning-hands', 'command'), g(3, 'blindness', 'scorching-ray'), g(5, 'fireball', 'stinking-cloud'), g(7, 'wall-of-fire', 'fire-shield'), g(9, 'cone-of-cold', 'flame-strike')],
  },
  'warlock:great-old-one': {
    name: '舊日支配者宗主', kind: 'expanded',
    grants: [g(1, 'dissonant-whispers', 'tashas-hideous-laughter'), g(3, 'detect-thoughts', 'phantasmal-force'), g(5, 'bestow-curse', 'slow'), g(7, 'dominate-beast', 'evards-black-tentacles'), g(9, 'dominate-person', 'telekinesis')],
  },
  'warlock:archfey': {
    name: '至高精類生物宗主', kind: 'expanded',
    grants: [g(1, 'faerie-fire', 'sleep'), g(3, 'calm-emotions', 'phantasmal-force'), g(5, 'blink', 'plant-growth'), g(7, 'dominate-beast', 'greater-invisibility'), g(9, 'dominate-person', 'seeming')],
  },
  'warlock:hexblade': {
    name: '咒劍士宗主', kind: 'expanded',
    grants: [g(1, 'shield', 'wrathful-smite'), g(3, 'blur', 'branding-smite'), g(5, 'blink', 'elemental-weapon'), g(7, 'phantasmal-killer', 'staggering-smite'), g(9, 'banishing-smite', 'cone-of-cold')],
  },

  /* ---------- 遊俠（常備）---------- */
  'ranger:gloom-stalker': {
    name: '幽域追獵者', kind: 'always',
    grants: [g(3, 'disguise-self'), g(5, 'misty-step'), g(9, 'fear')],
  },
  'ranger:swarmkeeper': {
    name: '叢集牧者', kind: 'always',
    grants: [g(3, 'mage-hand', 'faerie-fire'), g(5, 'web'), g(9, 'gaseous-form')],
  },

  /* ---------- 術士 ---------- */
  'sorcerer:storm': {
    name: '風暴術士', kind: 'always',
    grants: [g(6, 'create-or-destroy-water', 'thunderwave', 'gust-of-wind', 'sleet-storm', 'call-lightning')],
    note: '6 級風暴法術；wiki 未說明是否佔習得法術名額，這裡視為不佔。',
  },
  'sorcerer:draconic': {
    name: '龍族血脈', kind: 'always', grants: [], ancestry: true,
    note: '1 級選擇龍族血統，獲得對應法術（常備，消耗法術位施放）；6 級元素親和：該元素的法術傷害 + 魅力調整值。',
  },
  'sorcerer:shadow': {
    name: '幽影魔法', kind: 'always',
    grants: [g(3, 'darkness')],
    note: '黑暗術也可花 2 點術法點以「暗夜之眼」施放。',
  },

  /* ---------- 吟遊詩人：魔法秘密 ---------- */
  bard: {
    name: '魔法秘密', kind: 'always', grants: [],
    choices: [{ id: 'secrets10', level: 10, count: 2, label: '魔法秘密（任何職業的法術）', pool: { anyClass: true, minLevel: 0, maxLevel: 'class' } }],
  },
  'bard:lore': {
    name: '逸聞學院', kind: 'always', grants: [],
    choices: [{ id: 'secrets6', level: 6, count: 2, label: '額外魔法秘密（3 環以下、非吟遊詩人法術）', pool: { anyClass: true, minLevel: 0, maxLevel: 3, excludeClass: 'bard' } }],
  },

  /* ---------- 詭術師：免費的法師之手 ---------- */
  'rogue:arcane-trickster': {
    name: '詭術師', kind: 'always',
    grants: [g(3, 'mage-hand')],
    note: '法師之手免費獲得，不佔戲法名額。',
  },

  /* ---------- 非施法職業 ---------- */
  'monk:shadow': {
    name: '暗影宗', kind: 'always', ability: 'WIS',
    grants: [g(3, 'minor-illusion', 'pass-without-trace', 'darkness', 'darkvision', 'silence')],
    note: '暗影技藝：行旅無跡、黑暗術、黑暗視覺、沉默術各消耗 2 點氣。',
  },
  'monk:four-elements': {
    name: '四象宗', kind: 'always', ability: 'WIS', grants: [],
    choices: [
      { id: 'disc3', level: 3, count: 3, castLevel: 'own', label: '元素修行（3 級）：選 3 個', pool: DISCIPLINES_BY_TIER[3] },
      { id: 'disc6', level: 6, count: 1, castLevel: 'own', label: '元素修行（6 級）：選 1 個', pool: DISCIPLINES_BY_TIER[6] },
      { id: 'disc9', level: 9, count: 1, castLevel: 'own', label: '元素修行（9 級）：選 1 個', pool: DISCIPLINES_BY_TIER[6] },
      { id: 'disc11', level: 11, count: 1, castLevel: 'own', label: '元素修行（11 級）：選 1 個', pool: DISCIPLINES_BY_TIER[11] },
    ],
    note: '消耗氣點施放，不是法術；DC = 8 + 擅長 + 感知。9 級精通元素施法：多數攻擊修行 +1 顆傷害骰。',
  },
  'barbarian:wildheart': {
    name: '荒蠻之心', kind: 'always', ability: 'WIS',
    grants: [g(3, 'speak-with-animals')],
    note: '動物交談每長休一次。',
  },
  'fighter:arcane-archer': {
    name: '魔射手', kind: 'always', ability: 'INT', grants: [],
    choices: [{ id: 'archer-cantrip', level: 3, count: 1, label: '魔射手學識（戲法）', pool: ['guidance', 'light', 'true-strike'] }],
  },
};

export const LANDS: { id: string; name: string }[] = [
  { id: 'arctic', name: '極地' },
  { id: 'coast', name: '海灣' },
  { id: 'desert', name: '沙漠' },
  { id: 'forest', name: '森林' },
  { id: 'grassland', name: '草原' },
  { id: 'mountain', name: '山嶽' },
  { id: 'swamp', name: '沼澤' },
  { id: 'underdark', name: '幽暗地域' },
];

export const LAND_LEVELS = [3, 5, 7, 9];

/**
 * 龍族血統（遊戲 Passive：DraconicAncestry_*）：1 級獲得的法術，
 * 以及 6 級元素親和（ElementalAffinity_Damage）強化的傷害類型
 */
export const DRACONIC_ANCESTRIES: { id: string; name: string; element: string; spell: string }[] = [
  { id: 'black', name: '黑龍（強酸）', element: '強酸', spell: 'grease' },
  { id: 'blue', name: '藍龍（閃電）', element: '閃電', spell: 'witch-bolt' },
  { id: 'brass', name: '黃銅龍（火焰）', element: '火焰', spell: 'sleep' },
  { id: 'bronze', name: '青銅龍（閃電）', element: '閃電', spell: 'fog-cloud' },
  { id: 'copper', name: '赤銅龍（強酸）', element: '強酸', spell: 'tashas-hideous-laughter' },
  { id: 'gold', name: '金龍（火焰）', element: '火焰', spell: 'disguise-self' },
  { id: 'green', name: '綠龍（毒素）', element: '毒素', spell: 'ray-of-sickness' },
  { id: 'red', name: '紅龍（火焰）', element: '火焰', spell: 'burning-hands' },
  { id: 'silver', name: '銀龍（寒冷）', element: '寒冷', spell: 'feather-fall' },
  { id: 'white', name: '白龍（寒冷）', element: '寒冷', spell: 'armour-of-agathys' },
];

/** 大地 → 德魯伊等級 → 結社法術 */
export const LAND_SPELLS: Record<string, Record<number, string[]>> = {
  arctic: { 3: ['hold-person', 'spike-growth'], 5: ['sleet-storm', 'haste'], 7: ['conjure-minor-elementals', 'ice-storm'], 9: ['cone-of-cold', 'contagion'] },
  coast: { 3: ['mirror-image', 'misty-step'], 5: ['sleet-storm', 'call-lightning'], 7: ['freedom-of-movement', 'confusion'], 9: ['conjure-elemental', 'greater-restoration'] },
  desert: { 3: ['blur', 'silence'], 5: ['protection-from-energy', 'hypnotic-pattern'], 7: ['blight', 'wall-of-fire'], 9: ['wall-of-stone', 'insect-plague'] },
  forest: { 3: ['barkskin', 'hold-person'], 5: ['call-lightning', 'plant-growth'], 7: ['conjure-minor-elementals', 'grasping-vine'], 9: ['mass-cure-wounds', 'contagion'] },
  grassland: { 3: ['invisibility', 'pass-without-trace'], 5: ['daylight', 'haste'], 7: ['freedom-of-movement', 'polymorph'], 9: ['greater-restoration', 'insect-plague'] },
  mountain: { 3: ['mirror-image', 'spike-growth'], 5: ['lightning-bolt', 'fly'], 7: ['stoneskin', 'dominate-beast'], 9: ['wall-of-stone', 'conjure-elemental'] },
  swamp: { 3: ['melfs-acid-arrow', 'darkness'], 5: ['stinking-cloud', 'vampiric-touch'], 7: ['blight', 'grasping-vine'], 9: ['insect-plague', 'cloudkill'] },
  underdark: { 3: ['web', 'misty-step'], 5: ['gaseous-form', 'stinking-cloud'], 7: ['greater-invisibility', 'dominate-beast'], 9: ['contagion', 'cloudkill'] },
};
