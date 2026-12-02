// 魔導士魔契恩澤（3 級選擇，5 級加深魔契），以 bg3.wiki 遊戲內規則為準

export type PactBoonId = 'blade' | 'chain' | 'tome';

export interface PactBoonDef {
  id: PactBoonId;
  name: string;
  desc: string;
  /** 5 級加深魔契 */
  deepened: string;
}

export const PACT_BOONS: PactBoonDef[] = [
  {
    id: 'blade',
    name: '刃之魔契',
    desc: '召喚或綁定魔契武器（擅長使用），以魅力進行攻擊與傷害，傷害視為魔法。',
    deepened: '使用魔契武器時獲得額外攻擊（不與其他額外攻擊來源疊加）。',
  },
  {
    id: 'chain',
    name: '鏈之魔契',
    desc: '獲得魔寵，可選動物、小惡魔或夸賽魅形態。',
    deepened: '魔寵也獲得額外攻擊。',
  },
  {
    id: 'tome',
    name: '書之魔契',
    desc: '影之書：習得神導術、惡毒嘲笑、荊棘之鞭三個戲法。',
    deepened: '每長休可各施放一次操縱死屍、加速、召雷術（以 3 環施放，不消耗法術位）。',
  },
];

export const PACT_BOON_MAP = Object.fromEntries(PACT_BOONS.map((p) => [p.id, p])) as Record<
  PactBoonId,
  PactBoonDef
>;

/** 書之魔契的戲法與加深魔契法術 */
export const TOME_CANTRIPS = ['guidance', 'vicious-mockery', 'thorn-whip'];
export const TOME_DEEPENED_SPELLS = ['animate-dead', 'haste', 'call-lightning'];
