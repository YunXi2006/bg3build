// 承傷期望：敵人攻擊或豁免型法術對角色每回合造成的期望傷害。
// 抗性、傷害減免、反應（護盾術、直覺閃避…）與反射閃避都在這裡套用。
import type { AbilityKey } from '../types';
import { parseDice, diceAvg, diceOnlyAvg } from './dice';
import { hitChances, saveFailChance, type AdvState } from './dpr';
import { PHYSICAL, type DamageType } from './defence';

/** 傷害來源：非魔法武器（重甲大師可減）、魔法武器、法術（防衛靈光可減半） */
export type DamageSource = 'weapon' | 'magic' | 'spell';

export interface IncomingAttack {
  attackBonus: number;
  /** 每回合攻擊次數 */
  attacks: number;
  dice: string;
  type: DamageType;
  source: DamageSource;
  ranged: boolean;
  /** 敵人的優勢狀態（已與角色給的劣勢合併） */
  adv: AdvState;
}

export interface IncomingSave {
  dc: number;
  ability: AbilityKey;
  /** 每回合次數 */
  count: number;
  dice: string;
  type: DamageType;
  /** 成功時傷害減半（否則成功無傷） */
  half: boolean;
}

export type ReactionId = 'none' | 'shield' | 'uncanny' | 'deflect' | 'duellist' | 'flare' | 'block';

export interface DefenderState {
  ac: number;
  saveBonus: Record<AbilityKey, number>;
  saveAdv: Record<AbilityKey, boolean>;
  /** 豁免劣勢（與優勢同時存在時抵消） */
  saveDis?: Record<AbilityKey, boolean>;
  /** 豁免另加 1dN（0 = 沒有） */
  saveDie?: number;
  /** 半身人幸運：豁免擲出 1 時重擲 */
  luck?: boolean;
  /** 生效中的抗性／免疫（常駐＋開啟的條件效果） */
  resist: Partial<Record<DamageType, 'resist' | 'immune'>>;
  /** 防衛靈光：法術傷害抗性 */
  spellResist: boolean;
  /** 非魔法揮砍／穿刺／鈍擊傷害的固定減免（重甲大師 3） */
  flatReduction: number;
  /** 所有傷害的固定減免（魔法板甲、黯獄護甲…） */
  allReduction?: number;
  /** 武器攻擊的物理傷害抗性（堅毅之甲的劍刃防護） */
  weaponResist?: boolean;
  /** 不會被致命一擊 */
  critImmune?: boolean;
  /** 移位斗篷：攻擊具劣勢，直到你受到傷害 */
  displacement?: boolean;
  /** 多重攻擊防禦（獵人 7 級）：命中你之後，該敵人這回合的攻擊 −4 */
  multiattackDefence?: boolean;
  /** 反射閃避（敏捷豁免） */
  evasion: boolean;
  reaction: ReactionId;
  /** 撥擋飛彈的平均減免 */
  deflectAvg: number;
  /** 防禦式決鬥的 AC 加值（擅長加值） */
  duellistBonus: number;
}

export interface TakenResult {
  /** 每回合期望承受傷害 */
  dmg: number;
  /** 攻擊：每次攻擊的命中率；豁免：每次豁免的失敗率 */
  pHit: number;
  pCrit: number;
  /** 命中（或豁免失敗）時的平均傷害（已套用抗性與減免） */
  perHit: number;
  /** 每回合使用反應的機率 */
  reactionUse: number;
  notes: string[];
}

const isWeapon = (source: DamageSource) => source !== 'spell';

/** 傷害類型與來源對應的倍率 */
function multiplier(d: DefenderState, type: DamageType, source: DamageSource): number {
  const r = d.resist[type];
  if (r === 'immune') return 0;
  if (r === 'resist') return 0.5;
  if (d.spellResist && source === 'spell') return 0.5;
  if (d.weaponResist && isWeapon(source) && PHYSICAL.includes(type)) return 0.5;
  return 1;
}

/** 單次傷害（平均）套用固定減免與抗性 */
function mitigate(d: DefenderState, raw: number, type: DamageType, source: DamageSource, extraReduce = 0): number {
  let x = raw - extraReduce - (d.allReduction ?? 0);
  if (source === 'weapon' && PHYSICAL.includes(type)) x -= d.flatReduction;
  return Math.max(0, x) * multiplier(d, type, source);
}

const combineAdv = (a: AdvState, b: AdvState): AdvState => {
  if (a === b) return a;
  if (a === 'normal') return b;
  if (b === 'normal') return a;
  return 'normal'; // 優勢與劣勢抵消
};

export function attackTaken(a: IncomingAttack, d: DefenderState): TakenResult {
  const terms = parseDice(a.dice);
  const avg = diceAvg(terms);
  const critExtra = d.critImmune ? 0 : diceOnlyAvg(terms);
  const notes: string[] = [];
  const n = Math.max(0, a.attacks);

  /** 對指定 AC、優勢狀態的單次攻擊期望傷害 */
  const single = (ac: number, adv: AdvState, extraReduce = 0, halve = false) => {
    const { pHit, pCrit } = hitChances(a.attackBonus, ac, adv);
    const k = halve ? 0.5 : 1;
    const hit = mitigate(d, avg, a.type, a.source, extraReduce) * k;
    const crit = mitigate(d, avg + critExtra, a.type, a.source, extraReduce) * k;
    return { e: (pHit - pCrit) * hit + pCrit * crit, pHit, pCrit };
  };

  // 第一次被命中前後兩種狀態：移位斗篷（命中前劣勢）、多重攻擊防禦（命中後 −4）
  // dispOn[i] = 第 i 次攻擊時還沒被命中過的機率
  const staged = !!d.displacement || !!d.multiattackDefence;
  const preAdv = (adv: AdvState) => (d.displacement ? combineAdv(adv, 'dis') : adv);
  const postAc = d.multiattackDefence ? 4 : 0;
  const dispOn: number[] = [];
  {
    let w = 1;
    const pPre = single(d.ac, preAdv(a.adv)).pHit;
    for (let i = 0; i < n; i++) {
      dispOn.push(w);
      w *= 1 - pPre;
    }
  }
  /** 第 i 次攻擊（混合命中前後兩種狀態） */
  const at = (i: number, ac: number, extraReduce = 0, halve = false, forceDis = false) => {
    const adv = forceDis ? combineAdv(a.adv, 'dis') : a.adv;
    if (!staged) return single(ac, adv, extraReduce, halve);
    const w = dispOn[i] ?? 0;
    const on = single(ac, preAdv(adv), extraReduce, halve);
    const off = single(ac + postAc, adv, extraReduce, halve);
    return { e: w * on.e + (1 - w) * off.e, pHit: w * on.pHit + (1 - w) * off.pHit, pCrit: w * on.pCrit + (1 - w) * off.pCrit };
  };

  let dmg = 0;
  let reactionUse = 0;
  let u = 1; // 反應尚未使用的機率

  const reaction = d.reaction;
  if (reaction === 'shield') {
    // 護盾術：會命中但 AC +5 就不會命中時才施放；之後到下回合 AC 都 +5。
    // 不論何時施放，每次攻擊的結果都等於對 AC +5 擲骰。
    for (let i = 0; i < n; i++) {
      const up = at(i, d.ac + 5);
      dmg += up.e;
      u *= 1 - (at(i, d.ac).pHit - up.pHit);
    }
    reactionUse = 1 - u;
    notes.push(`護盾術：每回合約 ${Math.round(reactionUse * 100)}% 機率用掉 1 環法術位`);
  } else if (reaction === 'duellist' && !a.ranged) {
    // 防禦式決鬥：AC + 擅長加值能擋下時才用，只對該次攻擊
    for (let i = 0; i < n; i++) {
      const base = at(i, d.ac);
      const up = at(i, d.ac + d.duellistBonus);
      dmg += u * up.e + (1 - u) * base.e;
      u *= 1 - (base.pHit - up.pHit);
    }
    reactionUse = 1 - u;
  } else if (reaction === 'uncanny') {
    // 直覺閃避：第一次被命中時傷害減半
    for (let i = 0; i < n; i++) {
      const base = at(i, d.ac);
      dmg += u * at(i, d.ac, 0, true).e + (1 - u) * base.e;
      u *= 1 - base.pHit;
    }
    reactionUse = 1 - u;
  } else if (reaction === 'deflect' && a.ranged) {
    // 撥擋飛彈：第一次被遠程攻擊命中時減少傷害
    for (let i = 0; i < n; i++) {
      const base = at(i, d.ac);
      dmg += u * at(i, d.ac, d.deflectAvg).e + (1 - u) * base.e;
      u *= 1 - base.pHit;
    }
    reactionUse = 1 - u;
  } else if (reaction === 'flare' && n > 0) {
    // 守禦閃光：第一次攻擊具劣勢
    for (let i = 0; i < n; i++) dmg += at(i, d.ac, 0, false, i === 0).e;
    reactionUse = 1;
  } else {
    for (let i = 0; i < n; i++) dmg += at(i, d.ac).e;
    if (reaction === 'duellist') notes.push('防禦式決鬥只對近戰攻擊有效');
    if (reaction === 'deflect') notes.push('撥擋飛彈只對遠程武器攻擊有效');
    if (reaction === 'block') notes.push('盾牌大師格擋只對敏捷豁免有效');
  }

  const rn = resistNote(d, a.type, a.source);
  if (rn) notes.push(rn);
  if (a.source === 'weapon' && PHYSICAL.includes(a.type) && d.flatReduction) {
    notes.push(`非魔法物理傷害每擊 −${d.flatReduction}`);
  }
  if (d.allReduction) notes.push(`所有傷害每擊 −${d.allReduction}`);
  if (d.critImmune) notes.push('不會被致命一擊');
  if (d.multiattackDefence && n > 1) notes.push('多重攻擊防禦：命中你之後的攻擊 −4');
  if (d.displacement && n > 0) {
    notes.push(`移位斗篷：攻擊具劣勢直到你受傷（平均約前 ${fmtN(dispOn.reduce((x, y) => x + y, 0))} 次攻擊）`);
  }

  const base = single(d.ac, a.adv);
  return {
    dmg,
    pHit: base.pHit,
    pCrit: d.critImmune ? 0 : base.pCrit,
    perHit: mitigate(d, avg, a.type, a.source),
    reactionUse,
    notes,
  };
}

const fmtN = (x: number) => (Math.round(x * 10) / 10).toString();

/** 豁免失敗率：含 1dN 加值與優勢／劣勢（加值骰只擲一次，d20 擲兩次） */
export function saveFailWith(dc: number, bonus: number, adv: boolean, dis: boolean, die = 0, luck = false): number {
  const ks = die > 0 ? Array.from({ length: die }, (_, i) => i + 1) : [0];
  const one = (k: number) => {
    const p = saveFailChance(dc, bonus + k, luck);
    if (adv && !dis) return p * p; // 兩次都失敗才算失敗
    if (dis && !adv) return 1 - (1 - p) * (1 - p);
    return p;
  };
  return ks.reduce((s, k) => s + one(k), 0) / ks.length;
}

export function saveTaken(s: IncomingSave, d: DefenderState): TakenResult {
  const raw = diceAvg(parseDice(s.dice));
  const full = mitigate(d, raw, s.type, 'spell');
  const adv = d.saveAdv[s.ability];
  const dis = !!d.saveDis?.[s.ability];
  const pFail = saveFailWith(s.dc, d.saveBonus[s.ability], adv, dis, d.saveDie ?? 0, !!d.luck);
  const notes: string[] = [];
  const n = Math.max(0, s.count);

  // 反射閃避：成功無傷、失敗減半（只限敏捷、成功減半的效果）
  const evadeCase = (evade: boolean) => {
    if (evade && s.half) return pFail * full * 0.5;
    return pFail * full + (1 - pFail) * (s.half ? full * 0.5 : 0);
  };
  const dex = s.ability === 'DEX';
  const evasion = d.evasion && dex;
  let dmg = evadeCase(evasion) * n;
  let reactionUse = 0;
  if (evasion && s.half) notes.push('反射閃避：成功無傷、失敗只受一半');
  if (d.reaction === 'block' && dex && s.half && !evasion && n > 0) {
    // 盾牌大師格擋：每回合一次，效果同反射閃避
    dmg = evadeCase(true) + evadeCase(false) * (n - 1);
    reactionUse = 1;
    notes.push('盾牌大師格擋：第一次豁免成功無傷、失敗只受一半');
  }
  if (adv && dis) notes.push('豁免優勢與劣勢抵消');
  else if (adv) notes.push('豁免具優勢');
  else if (dis) notes.push('豁免具劣勢');
  if (d.saveDie) notes.push(`豁免 +1d${d.saveDie}`);
  if (d.luck) notes.push('半身人幸運：擲出 1 重擲');
  const rn = resistNote(d, s.type, 'spell');
  if (rn) notes.push(rn);
  if (d.allReduction) notes.push(`所有傷害 −${d.allReduction}`);

  return { dmg, pHit: pFail, pCrit: 0, perHit: full, reactionUse, notes };
}

function resistNote(d: DefenderState, type: DamageType, source: DamageSource): string | null {
  const r = d.resist[type];
  if (r === 'immune') return `${type}免疫`;
  if (r === 'resist') return `${type}傷害減半（抗性）`;
  if (d.spellResist && source === 'spell') return '法術傷害減半（防衛靈光）';
  if (d.weaponResist && isWeapon(source) && PHYSICAL.includes(type)) return '武器攻擊物理傷害減半（劍刃防護）';
  return null;
}
