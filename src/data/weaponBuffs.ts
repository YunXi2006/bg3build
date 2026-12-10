// 會加在武器攻擊上的法術（以 bg3.wiki 遊戲內規則為準）

/** 專注型增益：持續期間每次武器命中都加傷害／命中（同時只能維持一個專注法術） */
export interface ConcentrationBuff {
  spellId: string;
  /** 每次命中的額外傷害骰 */
  dice?: string;
  /** 依施放環數的命中加值 */
  attack?: (slotLevel: number) => number;
  /** 依施放環數的傷害加值 */
  damage?: (slotLevel: number) => number;
  /** 依環數改變效果，需要選環數 */
  scales?: boolean;
  /** 只對近戰有效 */
  meleeOnly?: boolean;
  note?: string;
}

export const CONCENTRATION_BUFFS: ConcentrationBuff[] = [
  { spellId: 'hex', dice: '1d6', note: '對被詛咒的目標' },
  { spellId: 'hunters-mark', dice: '1d6', note: '對被標記的目標' },
  { spellId: 'divine-favour', dice: '1d4', note: '持續 3 回合' },
  { spellId: 'crusaders-mantle', dice: '1d4', note: '9 公尺內隊友也獲得' },
  {
    spellId: 'elemental-weapon', dice: '1d4', scales: true,
    attack: (lv) => (lv >= 5 ? 2 : 1),
    note: '5 環以上命中 +2',
  },
  {
    spellId: 'magic-weapon', scales: true,
    attack: (lv) => (lv >= 6 ? 3 : lv >= 4 ? 2 : 1),
    damage: (lv) => (lv >= 6 ? 3 : lv >= 4 ? 2 : 1),
    note: '4 環 +2、6 環 +3',
  },
];

/** 重擊法術：遊戲裡是一次武器攻擊（動作＋法術位，可取代額外攻擊中的一次），命中才有附加傷害 */
export interface SmiteSpell {
  spellId: string;
  dice: string;
  /** 每高一環增加的骰 */
  upcast?: string;
  concentration: boolean;
  /** 遠端武器也能用 */
  ranged?: boolean;
  note?: string;
}

export const SMITE_SPELLS: SmiteSpell[] = [
  { spellId: 'searing-smite', dice: '1d6', upcast: '1d6', concentration: true, note: '目標之後每回合再受 1d6 火焰（未計入）' },
  { spellId: 'thunderous-smite', dice: '2d6', concentration: false, note: '力量豁免檢定失敗則擊退並倒伏' },
  { spellId: 'wrathful-smite', dice: '1d6', concentration: true, note: '感知豁免檢定失敗則恐慌' },
  { spellId: 'branding-smite', dice: '2d6', upcast: '1d6', concentration: true, ranged: true, note: '遠端武器也可用' },
  { spellId: 'blinding-smite', dice: '3d8', concentration: false, note: '體質豁免檢定失敗則目盲' },
  { spellId: 'staggering-smite', dice: '4d6', concentration: true, note: '感知豁免檢定失敗則踉蹌' },
  { spellId: 'banishing-smite', dice: '5d10', concentration: true, ranged: true, note: '剩 49 以下生命值的目標被放逐' },
];

/** 重擊法術的傷害骰（含升環） */
export function smiteSpellDice(smite: SmiteSpell, baseLevel: number, slotLevel: number): string {
  const extra = smite.upcast ? Math.max(0, slotLevel - baseLevel) : 0;
  if (extra === 0) return smite.dice;
  const [count, faces] = smite.dice.split('d').map(Number);
  const [upCount] = smite.upcast!.split('d').map(Number);
  return `${count + upCount * extra}d${faces}`;
}
