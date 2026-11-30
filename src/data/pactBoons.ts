// 契術師契約恩賜（3 級選擇，5 級契約深化），以 bg3.wiki 遊戲內規則為準

export type PactBoonId = 'blade' | 'chain' | 'tome';

export interface PactBoonDef {
  id: PactBoonId;
  name: string;
  desc: string;
  /** 5 級契約深化 */
  deepened: string;
}

export const PACT_BOONS: PactBoonDef[] = [
  {
    id: 'blade',
    name: '魔鎖之刃',
    desc: '召喚或綁定契約武器並擁有熟練，以魅力進行攻擊與傷害，傷害視為魔法。',
    deepened: '使用契約武器時獲得額外攻擊（不與其他額外攻擊來源疊加）。',
  },
  {
    id: 'chain',
    name: '魔鎖之鏈',
    desc: '獲得魔寵，可選動物、小惡魔或夸賽魅形態。',
    deepened: '魔寵也獲得額外攻擊。',
  },
  {
    id: 'tome',
    name: '魔鎖之典',
    desc: '影之書：習得神導術、惡毒嘲笑、荊棘之鞭三個戲法。',
    deepened: '每長休可各施放一次操縱死屍、加速術、召雷術（以 3 環施放，不消耗法術位）。',
  },
];

export const PACT_BOON_MAP = Object.fromEntries(PACT_BOONS.map((p) => [p.id, p])) as Record<
  PactBoonId,
  PactBoonDef
>;

/** 魔鎖之典的戲法與契約深化法術 */
export const TOME_CANTRIPS = ['guidance', 'vicious-mockery', 'thorn-whip'];
export const TOME_DEEPENED_SPELLS = ['animate-dead', 'haste', 'call-lightning'];
