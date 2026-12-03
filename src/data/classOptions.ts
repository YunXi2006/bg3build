// 魔導士「魔能祈喚」與術士「超魔」：取自遊戲 PassiveLists.lsx／Progressions.lsx／Passive.txt，
// 名稱與說明對照官方繁體中文語言檔

export interface ClassOptionDef {
  id: string;
  name: string;
  nameEn: string;
  desc: string;
  /** 可選取的最低職業等級 */
  level: number;
}

export interface InvocationDef extends ClassOptionDef {
  /** 給予的法術 */
  spells?: string[];
  /** free = 不消耗法術位（castLevel 固定為法術本身環數）；slot = 使用魔導士法術位 */
  cast?: 'free' | 'slot';
}

export const INVOCATIONS: InvocationDef[] = [
  { id: 'agonizing-blast', name: '苦痛魔爆', nameEn: 'Agonising Blast', level: 2,
    desc: '魔能爆每道光束的傷害加上魅力調整值（不為負時）。' },
  { id: 'armour-of-shadows', name: '暗影護甲', nameEn: 'Armour of Shadows', level: 2, spells: ['mage-armour'], cast: 'free',
    desc: '可隨時對自己施放魔法護甲，不消耗法術位。' },
  { id: 'beast-speech', name: '野獸之語', nameEn: 'Beast Speech', level: 2, spells: ['speak-with-animals'], cast: 'free',
    desc: '可隨時施展動物交談，不消耗法術位。' },
  { id: 'beguiling-influence', name: '誘導話術', nameEn: 'Beguiling Influence', level: 2,
    desc: '獲得欺瞞與說服技能擅長。' },
  { id: 'devils-sight', name: '惡魔視界', nameEn: "Devil's Sight", level: 2,
    desc: '能在魔法及非魔法的黑暗中正常看見 24 公尺內的物體。' },
  { id: 'fiendish-vigour', name: '魔族活力', nameEn: 'Fiendish Vigour', level: 2, spells: ['false-life'], cast: 'free',
    desc: '可隨時對自己施放 1 環的虛假生命，不消耗法術位。' },
  { id: 'mask-of-many-faces', name: '千面之臉', nameEn: 'Mask of Many Faces', level: 2, spells: ['disguise-self'], cast: 'free',
    desc: '可隨時施展偽裝術，不消耗法術位。' },
  { id: 'one-with-shadows', name: '融身入影', nameEn: 'One with Shadows', level: 2,
    desc: '在黑暗或微光中，以動作隱形，直到移動或採取行動。' },
  { id: 'repelling-blast', name: '斥力魔爆', nameEn: 'Repelling Blast', level: 2,
    desc: '魔能爆命中時，將目標推離至多 4.5 公尺（可切換）。不增加傷害。' },
  { id: 'thief-of-five-fates', name: '命運竊賊', nameEn: 'Thief of Five Fates', level: 2, spells: ['bane'], cast: 'slot',
    desc: '每次長休一次，以魔導士法術位施展災禍術。' },
  { id: 'mire-the-mind', name: '精神泥沼', nameEn: 'Mire the Mind', level: 5, spells: ['slow'], cast: 'slot',
    desc: '以魔導士法術位施展緩慢術（每長休一次）。' },
  { id: 'sign-of-ill-omen', name: '凶兆符記', nameEn: 'Sign of Ill Omen', level: 5, spells: ['bestow-curse'], cast: 'slot',
    desc: '以魔導士法術位施展降咒（每長休一次）。' },
  { id: 'book-of-ancient-secrets', name: '遠古奧秘之書', nameEn: 'Book of Ancient Secrets', level: 7,
    spells: ['ray-of-sickness', 'chromatic-orb', 'silence'], cast: 'free',
    desc: '獲得疾病射線、繁綵球與沉默術，每次長休各可施展一次，不消耗法術位。' },
  { id: 'dreadful-word', name: '恐懼箴言', nameEn: 'Dreadful Word', level: 7, spells: ['confusion'], cast: 'slot',
    desc: '以魔導士法術位施展困惑術（每長休一次）。' },
  { id: 'sculptor-of-flesh', name: '血肉雕刻家', nameEn: 'Sculptor of Flesh', level: 7, spells: ['polymorph'], cast: 'slot',
    desc: '以魔導士法術位施展變形術（每長休一次）。' },
  { id: 'minions-of-chaos', name: '混沌手下', nameEn: 'Minions of Chaos', level: 9, spells: ['conjure-elemental'], cast: 'slot',
    desc: '以魔導士法術位施展召喚元素生物（每長休一次）。' },
  { id: 'otherworldly-leap', name: '界域跳躍', nameEn: 'Otherworldly Leap', level: 9, spells: ['jump'], cast: 'free',
    desc: '可施展強化跳躍，不消耗法術位。' },
  { id: 'whispers-of-the-grave', name: '墳墓低語', nameEn: 'Whispers of the Grave', level: 9, spells: ['speak-with-dead'], cast: 'free',
    desc: '可施展死者交談，不消耗法術位。' },
  { id: 'lifedrinker', name: '飲命者', nameEn: 'Lifedrinker', level: 12,
    desc: '近戰武器攻擊命中時，額外造成等同魅力調整值的黯蝕傷害。' },
];

export interface MetamagicDef extends ClassOptionDef {
  /** 術法點花費說明 */
  cost: string;
}

/** 術士 2 級只能從前 4 種選，3 級起 7 種都可選（遊戲 PassiveLists） */
export const METAMAGIC: MetamagicDef[] = [
  { id: 'careful', name: '謹慎法術', nameEn: 'Careful Spell', level: 2, cost: '1 術法點',
    desc: '盟友自動通過此法術的豁免檢定。' },
  { id: 'distant', name: '遠距法術', nameEn: 'Distant Spell', level: 2, cost: '1 術法點',
    desc: '法術射程增加 50%；觸碰法術射程變為 9 公尺。' },
  { id: 'extended', name: '延長法術', nameEn: 'Extended Spell', level: 2, cost: '1 術法點',
    desc: '法術帶來的狀態、召喚物和地表持續時間加倍。' },
  { id: 'twinned', name: '成雙法術', nameEn: 'Twinned Spell', level: 2, cost: '法術環數（戲法 1）術法點',
    desc: '只能指定 1 個生物的法術可以再指定一個生物。' },
  { id: 'heightened', name: '高強法術', nameEn: 'Heightened Spell', level: 3, cost: '3 術法點',
    desc: '目標對此法術的第一次豁免檢定具有劣勢。' },
  { id: 'quickened', name: '瞬發法術', nameEn: 'Quickened Spell', level: 3, cost: '3 術法點',
    desc: '消耗動作的法術改為消耗附贈動作。' },
  { id: 'subtle', name: '默發法術', nameEn: 'Subtle Spell', level: 3, cost: '1 術法點',
    desc: '被沉默時仍可施展法術。' },
];

/** 各等級的選擇（遊戲 Progressions：魔導士 2 級 2 個，5／7／9／12 級各 1 個；術士 2 級 2 個，3、10 級各 1 個） */
export const INVOCATION_PICKS = [
  { level: 2, count: 2 },
  { level: 5, count: 1 },
  { level: 7, count: 1 },
  { level: 9, count: 1 },
  { level: 12, count: 1 },
];
export const METAMAGIC_PICKS = [
  { level: 2, count: 2 },
  { level: 3, count: 1 },
  { level: 10, count: 1 },
];

/**
 * 可用成雙法術的法術：依遊戲 TwinnedTargetSpellCheck／TwinnedProjectileSpellCheck
 * （單一目標、無範圍、非召喚；排除巫術箭、鏈狀閃電、迷蹤步、光亮術、死者交談），對照各法術的遊戲資料算出。
 * 魔能爆 5 級起有多道光束，不能成雙；歐提路克冰封法球的傷害是範圍爆炸，不列入。
 */
export const TWINNABLE = new Set([
  'animal-friendship', 'animate-dead', 'arcane-lock', 'banishment', 'barkskin', 'bestow-curse', 'blight',
  'blinding-smite', 'blindness', 'bone-chill', 'booming-blade', 'charm-person', 'chromatic-orb',
  'compelled-duel', 'contagion', 'counterspell', 'crown-of-madness', 'cure-wounds', 'darkvision', 'death-ward',
  'disintegrate', 'dissonant-whispers', 'dominate-beast', 'dominate-person', 'enhance-ability', 'enthrall',
  'eyebite', 'feign-death', 'find-familiar', 'fire-bolt', 'flesh-to-stone', 'fly', 'freedom-of-movement',
  'friends', 'gaseous-form', 'goodberry', 'greater-invisibility', 'greater-restoration', 'guidance',
  'guiding-bolt', 'hail-of-thorns', 'harm', 'haste', 'heal', 'healing-word', 'heat-metal', 'heroism', 'hex',
  'hold-monster', 'hold-person', 'hunters-mark', 'inflict-wounds', 'invisibility', 'jump', 'knock',
  'lesser-restoration', 'longstrider', 'melfs-acid-arrow',
  'otilukes-resilient-sphere', 'ottos-irresistible-dance', 'phantasmal-force', 'phantasmal-killer',
  'planar-binding', 'poison-spray', 'polymorph', 'protection-from-energy', 'protection-from-evil-and-good',
  'protection-from-poison', 'ray-of-enfeeblement', 'ray-of-frost', 'ray-of-sickness', 'remove-curse',
  'resistance', 'sacred-flame', 'sanctuary', 'searing-smite', 'shield-of-faith', 'shocking-grasp',
  'staggering-smite', 'stoneskin', 'tashas-hideous-laughter', 'thorn-whip', 'thunderous-smite',
  'toll-the-dead', 'true-strike', 'vampiric-touch', 'vicious-mockery', 'warding-bond', 'wrathful-smite',
]);
