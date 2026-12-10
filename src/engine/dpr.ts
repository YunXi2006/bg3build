// 傷害期望（DPR）計算引擎

import { parseDice, diceAvg, diceOnlyAvg, firstDieAvg, scaleDice, type DiceTerm } from './dice';
import type { SpellDef } from '../types';

export type AdvState = 'normal' | 'adv' | 'dis';

/** d20 擲骰：命中率與致命一擊率 */
export function hitChances(
  attackBonus: number,
  targetAC: number,
  adv: AdvState,
  critRange = 20,
  /** 半身人幸運：擲出 1 時重擲一次（優勢時兩顆各自判斷） */
  rerollOnes = false,
): { pHit: number; pCrit: number } {
  const need = targetAC - attackBonus; // 需要擲出的點數
  // 擲 1 必定未命中、擲 20 必定命中
  let p = (21 - need) / 20;
  p = Math.min(0.95, Math.max(0.05, p));
  let c = (21 - critRange) / 20;
  // 致命一擊必定命中（bg3.wiki〈Critical hit〉），致命範圍 19～20 時命中率至少 10%
  p = Math.max(p, c);
  if (rerollOnes) {
    p += p / 20;
    c += c / 20;
  }

  if (adv === 'adv') {
    p = 1 - (1 - p) * (1 - p);
    c = 1 - (1 - c) * (1 - c);
  } else if (adv === 'dis') {
    p = p * p;
    c = c * c;
  }
  c = Math.min(c, p);
  return { pHit: p, pCrit: c };
}

/** 豁免檢定失敗率（目標豁免檢定加值 vs 施法 DC） */
export function saveFailChance(dc: number, saveBonus: number, rerollOnes = false): number {
  // 目標擲 d20 + saveBonus >= DC 即成功；BG3 豁免沒有「擲 20 必定成功、擲 1 必定失敗」
  // （bg3.wiki〈Saving throws〉：只有專注與對話檢定例外）
  const pFail = Math.min(1, Math.max(0, (dc - saveBonus - 1) / 20));
  if (!rerollOnes) return pFail;
  // 半身人幸運：擲出 1 改用重擲結果
  const fail1 = 1 + saveBonus < dc ? 1 : 0;
  return pFail - fail1 / 20 + pFail / 20;
}

/** 目標豁免檢定具劣勢（高強法術）：擲兩次取低，兩次都成功才算成功 */
function saveFail(dc: number, saveBonus: number, disadvantage?: boolean): number {
  const p = saveFailChance(dc, saveBonus);
  return disadvantage ? 1 - (1 - p) ** 2 : p;
}

export interface WeaponAttackInput {
  attackBonus: number;
  /** 半身人幸運：攻擊擲骰擲出 1 時重擲 */
  luck?: boolean;
  targetAC: number;
  adv: AdvState;
  critRange: number;
  /** 主要攻擊次數（額外攻擊） */
  attacks: number;
  /** 附贈行動攻擊次數（疾風連擊=2 等） */
  bonusAttacks: number;
  /** 武器傷害骰 */
  weaponDice: string;
  /** 巨武戰鬥風格：1、2 重擲 */
  rerollLow: boolean;
  /** 兇蠻打手：近戰武器傷害骰擲兩次取較高 */
  savage?: boolean;
  /** 固定傷害加值（屬性調整值＋狂暴＋決鬥＋GWM 等） */
  flatBonus: number;
  /** 每次命中附加的傷害骰（脆弱詛咒 / 獵人印記 / 精通至聖斬…） */
  perHitDice: string;
  /** 每回合一次的傷害骰（偷襲） */
  oncePerTurnDice: string;
  /** 只加在主要攻擊／附贈行動攻擊的傷害骰（火蛇利牙：主攻擊 +1d10、之後 +1d4） */
  mainExtraDice?: string;
  bonusExtraDice?: string;
  /** 致命一擊時額外武器骰數（兇蠻致命一擊 1、半獸人蠻性 1，可疊加） */
  extraCritDies: number;
  /** 至聖斬 */
  smite?: SmiteInput;
  /** 重擊法術：每回合一次、加在第一次命中（致命一擊時骰數加倍） */
  smiteSpellDice?: string;
  /** 只在致命一擊時的附加傷害期望值（惡毒短劍 7、偷生之劍 10） */
  critOnlyDamage?: number;
  /** 命中必定是致命一擊（刺客暗殺：目標突襲） */
  autoCrit?: boolean;
  /** 只加在其中幾次攻擊的傷害骰（戰技、劍煌、奧術射擊、懼怖伏兵），致命一擊加倍 */
  partialDice?: { count: number; dice: string }[];
  /** 每回合第一次命中觸發的傷害骰（叢集、神聖打擊、巨像屠夫），致命一擊加倍 */
  onceOnHitDice?: string[];
  /** 副手攻擊：取代附贈行動攻擊，用副手武器自己的命中與傷害 */
  offhand?: {
    attackBonus: number;
    weaponDice: string;
    flatBonus: number;
    perHitDice: string;
    rerollLow?: boolean;
    savage?: boolean;
    critOnlyDamage?: number;
    damageMult?: number;
  };
  /** 武器動作（取代攻擊動作的那一擊；劈砍 count = 目標數），用自己的命中與傷害 */
  actionAttack?: {
    attackBonus: number;
    weaponDice: string;
    flatBonus: number;
    perHitDice: string;
    rerollLow?: boolean;
    critOnlyDamage?: number;
    damageMult?: number;
    count: number;
  };
  /** 備戰：本回合傷害骰不超過此值就重擲取高（套用到所有武器攻擊） */
  brace?: number;
  /** 迅影連擊：每回合一次，有攻擊未命中時再攻擊一次 */
  missRetry?: boolean;
  /** 武器本身傷害（武器骰、固定加值、兇蠻致命一擊、偷襲）的倍率：目標易傷 = 2 */
  damageMult?: number;
  /** 精準攻擊：幾次攻擊的命中擲骰 + 卓越骰子（遊戲 PRECISION_ATTACK，攻擊前施放） */
  precision?: { count: number; die: string };
  /** 每輪額外的反應攻擊（藉機攻擊、哨兵、反擊），各自可加傷害骰 */
  reactionAttacks?: string[];
  /** 巨武器大師：主要攻擊有致命一擊時，附贈行動再攻擊一次（擊殺觸發不計） */
  critBonusAttack?: boolean;
}

/**
 * 至聖斬三種用法（BG3）：
 * first = 反應版，每回合一次，首次命中觸發（命中為致命一擊時改用致命一擊版）
 * crit  = 只在致命一擊時以反應觸發（骰數加倍）
 * every = 攻擊時直接施放，每次命中都斬（每次消耗一個法術位）
 */
export type SmiteMode = 'first' | 'crit' | 'every';

export interface SmiteInput {
  mode: SmiteMode;
  /** 至聖斬傷害骰（已含升環與對不死／魔族加骰），如 "3d8" */
  dice: string;
}

/** 至聖斬骰數：2d8，每高一環 +1d8，最多 5d8（4 環）；對不死／魔族再 +1d8 */
export function smiteDice(slotLevel: number, vsUndeadOrFiend: boolean): string {
  const n = Math.min(5, 1 + slotLevel) + (vsUndeadOrFiend ? 1 : 0);
  return `${n}d8`;
}

export interface DprBreakdown {
  dpr: number;
  pHit: number;
  pCrit: number;
  perAttack: number;
  /** 一般命中（非致命一擊）的平均傷害 */
  hitAvg?: number;
  note: string[];
  /** 至聖斬每回合預期消耗的法術位數 */
  smiteSlots?: number;
  /** 至聖斬貢獻的期望傷害 */
  smiteDpr?: number;
  /** 重擊法術貢獻的期望傷害 */
  smiteSpellDpr?: number;
}

export function weaponDpr(input: WeaponAttackInput): DprBreakdown {
  const hc = hitChances(input.attackBonus, input.targetAC, input.adv, input.critRange, input.luck);
  const pHit = hc.pHit;
  const pCrit = input.autoCrit ? hc.pHit : hc.pCrit;

  const wTerms = parseDice(input.weaponDice);
  const perHitTerms = parseDice(input.perHitDice || '');
  const onceTerms = parseDice(input.oncePerTurnDice || '');

  // 兇蠻打手（全部重擲取高）優先於備戰（門檻重擲）
  const sav: boolean | number = input.savage ? true : input.brace ?? false;
  const mult = input.damageMult ?? 1;
  const wAvg = mult * diceAvg(wTerms, input.rerollLow, sav);
  const wDiceOnly = mult * diceOnlyAvg(wTerms, input.rerollLow, sav);
  const perHitAvg = diceAvg(perHitTerms);

  // 致命一擊時骰子加倍（固定值不加倍），外加額外武器骰
  const critExtra =
    wDiceOnly + diceOnlyAvg(perHitTerms) + mult * input.extraCritDies * firstDieAvg(wTerms, input.rerollLow, sav);

  const perAttack =
    pHit * (wAvg + perHitAvg + mult * input.flatBonus) + pCrit * (critExtra + (input.critOnlyDamage ?? 0));
  const totalAttacks = input.attacks + input.bonusAttacks;
  // 只加在部分攻擊的額外骰（致命一擊時骰數加倍）
  const extraOf = (d?: string) => {
    const t = parseDice(d || '');
    return pHit * diceAvg(t) + pCrit * diceOnlyAvg(t);
  };
  // 自己命中與傷害的單次攻擊（副手攻擊、武器動作）
  const special = (sp: NonNullable<WeaponAttackInput['offhand']>) => {
    const oc = hitChances(sp.attackBonus, input.targetAC, input.adv, input.critRange, input.luck);
    const oCrit = input.autoCrit ? oc.pHit : oc.pCrit;
    const ow = parseDice(sp.weaponDice);
    const op = parseDice(sp.perHitDice || '');
    const osav: boolean | number = sp.savage ? true : input.brace ?? false;
    const om = sp.damageMult ?? 1;
    const dpr =
      oc.pHit * (om * (diceAvg(ow, sp.rerollLow, osav) + sp.flatBonus) + diceAvg(op)) +
      oCrit * (om * (diceOnlyAvg(ow, sp.rerollLow, osav) + input.extraCritDies * firstDieAvg(ow, sp.rerollLow, osav)) +
        diceOnlyAvg(op) + (sp.critOnlyDamage ?? 0));
    return { dpr, pHit: oc.pHit };
  };
  // 副手攻擊（取代附贈行動攻擊）
  const off = input.offhand;
  let offHit = 0;
  let offDpr = 0;
  if (off) {
    const r = special(off);
    offHit = r.pHit;
    offDpr = r.dpr;
  }
  // 武器動作
  const act = input.actionAttack;
  let actMissAll = 1;
  if (act && act.count > 0) {
    const r = special(act);
    offDpr += r.dpr * act.count;
    actMissAll = Math.pow(1 - r.pHit, act.count);
  }
  const bonusCount = off ? 0 : input.bonusAttacks;
  let dpr =
    (perAttack + extraOf(input.mainExtraDice)) * input.attacks +
    (perAttack + extraOf(input.bonusExtraDice)) * bonusCount +
    offDpr;
  // 精準攻擊：命中擲骰 + 卓越骰子，依骰面平均命中與致命一擊率
  if (input.precision && input.precision.count > 0) {
    const faces = parseDice(input.precision.die).find((t) => t.faces > 0)?.faces ?? 0;
    if (faces > 0) {
      let ph = 0;
      let pc = 0;
      for (let k = 1; k <= faces; k++) {
        const h = hitChances(input.attackBonus + k, input.targetAC, input.adv, input.critRange, input.luck);
        ph += h.pHit / faces;
        pc += (input.autoCrit ? h.pHit : h.pCrit) / faces;
      }
      const boosted =
        ph * (wAvg + perHitAvg + mult * input.flatBonus) + pc * (critExtra + (input.critOnlyDamage ?? 0));
      dpr += Math.min(input.precision.count, input.attacks) * (boosted - perAttack);
    }
  }
  // 反應攻擊（在別人的回合，不與本回合偷襲共用）
  for (const d of input.reactionAttacks ?? []) dpr += perAttack + extraOf(d);
  // 巨武器大師附贈攻擊：主要攻擊中至少一次致命一擊
  if (input.critBonusAttack && input.attacks > 0) {
    dpr += (1 - Math.pow(1 - pCrit, input.attacks)) * perAttack;
  }
  // 迅影連擊：有任何一次主要攻擊未命中，就多打一次（每回合一次）
  const pAllHit = Math.pow(pHit, input.attacks);
  const retry = input.missRetry && input.attacks > 0 ? 1 - pAllHit : 0;
  dpr += retry * perAttack;
  // 只加在幾次攻擊的骰子：不超過主要攻擊次數
  for (const p of input.partialDice ?? []) {
    dpr += Math.min(p.count, input.attacks) * extraOf(p.dice);
  }
  // 「至少命中一次」：主要攻擊、附贈行動攻擊、副手攻擊、迅影連擊
  const pMissAll =
    Math.pow(1 - pHit, input.attacks + bonusCount + retry) * (off ? 1 - offHit : 1) * actMissAll;
  const pAnyHit = 1 - pMissAll;
  const critShareAll = pHit > 0 ? pCrit / pHit : 0;
  for (const d of input.onceOnHitDice ?? []) {
    dpr += pAnyHit * diceAvg(parseDice(d)) * (1 + critShareAll);
  }

  // 偷襲：每回合一次，以「至少命中一次」的機率計算
  const note: string[] = [];
  if (onceTerms.length > 0) {
    // 偷襲骰在致命一擊時加倍（以觸發那次命中的致命一擊比例計）
    dpr += mult * diceAvg(onceTerms) * pAnyHit * (1 + critShareAll);
    note.push(`偷襲以至少命中一次的機率（${Math.round(pAnyHit * 100)}%）計入，致命一擊時骰數加倍`);
  }

  // 至聖斬（致命一擊時骰數加倍）
  let smiteSlots: number | undefined;
  let smiteDpr: number | undefined;
  if (input.smite && totalAttacks > 0) {
    const sAvg = diceAvg(parseDice(input.smite.dice));
    if (input.smite.mode === 'every') {
      smiteDpr = totalAttacks * (pHit * sAvg + pCrit * sAvg);
      smiteSlots = totalAttacks * pHit;
    } else if (input.smite.mode === 'first') {
      const pAnyHit = 1 - Math.pow(1 - pHit, totalAttacks);
      const critShare = pHit > 0 ? pCrit / pHit : 0;
      smiteDpr = pAnyHit * sAvg * (1 + critShare);
      smiteSlots = pAnyHit;
    } else {
      const pAnyCrit = 1 - Math.pow(1 - pCrit, totalAttacks);
      smiteDpr = pAnyCrit * 2 * sAvg;
      smiteSlots = pAnyCrit;
    }
    dpr += smiteDpr;
  }

  // 重擊法術：第一次命中觸發，命中若為致命一擊則骰數加倍
  let smiteSpellDpr: number | undefined;
  // 重擊法術在遊戲裡是一次武器攻擊（取代攻擊動作的其中一次），只有這一擊命中才有附加傷害；致命一擊骰數加倍
  if (input.smiteSpellDice && input.attacks > 0) {
    const t = parseDice(input.smiteSpellDice);
    smiteSpellDpr = pHit * diceAvg(t) + pCrit * diceOnlyAvg(t);
    dpr += smiteSpellDpr;
  }

  const hitAvg = wAvg + perHitAvg + mult * input.flatBonus;
  return { dpr, pHit, pCrit, perAttack, hitAvg, note, smiteSlots, smiteDpr, smiteSpellDpr };
}

export interface SpellDprInput {
  spell: SpellDef;
  /** 施放環數（戲法 = 0） */
  slotLevel: number;
  /** 角色總等級（戲法成長用） */
  characterLevel: number;
  spellAttackBonus: number;
  spellDC: number;
  targetAC: number;
  targetSaveBonus: number;
  adv: AdvState;
  /** 苦痛魔爆：魔能爆每道 + 施法關鍵屬性調整值 */
  agonizingMod: number;
  /** 法術攻擊致命一擊門檻（法術狙擊 −1，預設 20） */
  critRange?: number;
  /** 覆寫傷害骰／道數（武僧精通元素施法） */
  diceOverride?: string;
  raysOverride?: number;
  /** 不需判定的額外傷害（如風暴之心），附說明 */
  extraDamage?: { amount: number; note: string };
  /** 依傷害類型調整：倍率（濡溼：閃電、寒冷 ×2，火焰 ×½）、傷害骰取最大值（毀滅狂怒） */
  typeMod?: DamageTypeMod;
  /** 某傷害類型每次傷害 + 固定值（元素親和） */
  typeBonus?: { type: string; amount: number };
  /** 高強法術：目標第一次豁免檢定具劣勢 */
  saveDisadvantage?: boolean;
  /** 成雙法術：同時指定的目標數（傷害以總和計） */
  targets?: number;
  /** 每次傷害 + 固定值（威能長袍：戲法 + 魅力），攻擊型每道命中各加一次 */
  flatBonus?: number;
  /** 法術攻擊每次命中的附加骰（法威手套 1d8，致命一擊加倍） */
  hitDice?: string;
  /** 元素導師：這些傷害類型的傷害骰最低算 2（遊戲 MinimumRollResult(Damage,2)） */
  adeptTypes?: string[];
  /** 武器模式目前的武器：每次攻擊期望傷害、命中平均傷害（含武器傷害的法術用） */
  weapon?: { name: string; perAttack: number; hitAvg: number; pHit: number; ranged: boolean };
  /** 施法關鍵屬性調整值（addCastingMod 的法術用） */
  castingMod?: number;
  /** 半身人幸運：法術攻擊擲骰擲出 1 時重擲 */
  luck?: boolean;
}

export interface DamageTypeMod {
  mult: (type: string) => number;
  maxDice: (type: string) => boolean;
}

/** 傷害骰全部擲出最大值 */
function diceMax(terms: DiceTerm[]): number {
  return terms.reduce((sum, t) => sum + (t.faces === 0 ? t.count : t.count * t.faces), 0);
}
function diceOnlyMax(terms: DiceTerm[]): number {
  return terms.reduce((sum, t) => sum + (t.faces === 0 ? 0 : t.count * t.faces), 0);
}

/** 一段同類型傷害的期望值（含固定值）與僅骰子部分（致命一擊加倍用），已套用類型調整 */
function partValue(terms: DiceTerm[], type: string, mod?: DamageTypeMod, min2 = false) {
  const m = mod?.mult(type) ?? 1;
  const mx = mod?.maxDice(type) ?? false;
  // 骰出 1 改算 2：每顆 dN 期望 + 1/N
  const adj = min2 && !mx ? terms.reduce((s, t) => s + (t.faces > 0 ? t.count / t.faces : 0), 0) : 0;
  return {
    avg: m * ((mx ? diceMax(terms) : diceAvg(terms)) + adj),
    diceOnly: m * ((mx ? diceOnlyMax(terms) : diceOnlyAvg(terms)) + adj),
  };
}

export function spellDpr(input: SpellDprInput): DprBreakdown | null {
  const result = baseSpellDpr(input);
  if (!result) return null;
  const { spell } = input;
  // 命中與否都觸發的豁免檢定傷害（白霜之刃的爆炸），豁免檢定成功則無傷
  if (spell.bonusSave) {
    // 高強法術只影響第一次豁免檢定：主傷害就是豁免型時，爆炸是第二次
    const pFail = saveFail(input.spellDC, input.targetSaveBonus, input.saveDisadvantage && spell.attack !== 'save');
    const half = !!spell.bonusSave.half;
    let terms = parseDice(spell.bonusSave.dice);
    // 爆炸也隨升環加骰：冰刃只加在爆炸（bonusSave.upcastDice）；閃電箭每環主傷與爆炸各 +1d8
    const bUp = spell.bonusSave.upcastDice ?? (half ? spell.damage?.upcastDice : undefined);
    if (bUp && input.slotLevel > spell.level) {
      const up = parseDice(bUp);
      for (let i = 0; i < input.slotLevel - spell.level; i++) terms = [...terms, ...up];
    }
    const value = partValue(terms, spell.bonusSave.type, input.typeMod).avg;
    const extra = value * (pFail + (half ? (1 - pFail) * 0.5 : 0));
    result.dpr += extra;
    result.note.push(
      `另有 ${spell.bonusSave.dice} ${spell.bonusSave.type} 爆炸（豁免檢定失敗率 ${Math.round(pFail * 100)}%${half ? '，成功減半' : ''}，期望 +${extra.toFixed(1)}）`,
    );
  }
  // 含武器傷害的法術：荊雹術另擲武器攻擊；召喚箭雨的武器傷害併入豁免傷害
  if (spell.weaponDamage) {
    const w = input.weapon;
    if (!w || (spell.weaponRanged && !w.ranged)) {
      result.note.push(`需要${spell.weaponRanged ? '遠程' : ''}武器：武器模式選${spell.weaponRanged ? '遠程' : ''}武器後才會計入武器傷害`);
    } else if (spell.weaponDamage === 'hitSave') {
      // 誘捕攻擊：武器攻擊命中後目標才豁免
      result.dpr = result.dpr * w.pHit + w.perAttack;
      result.note.push(`武器攻擊（${w.name}）期望 +${w.perAttack.toFixed(1)}；命中（${Math.round(w.pHit * 100)}%）後才進行豁免`);
    } else if (spell.weaponDamage === 'attack') {
      result.dpr += w.perAttack;
      result.note.push(`另擲一次武器攻擊（${w.name}），期望 +${w.perAttack.toFixed(1)}`);
    } else {
      const pFail = saveFail(input.spellDC, input.targetSaveBonus, input.saveDisadvantage);
      const extra = w.hitAvg * (pFail + (1 - pFail) * 0.5);
      result.dpr += extra;
      result.note.push(`武器傷害（${w.name}，平均 ${w.hitAvg.toFixed(1)}）併入，豁免成功減半，期望 +${extra.toFixed(1)}`);
    }
  }
  if (input.saveDisadvantage) result.note.push('高強法術：目標第一次豁免檢定具劣勢');
  if (input.targets && input.targets > 1) {
    result.dpr *= input.targets;
    result.note.push(`成雙法術：${input.targets} 個目標，傷害合計`);
  }
  if (input.extraDamage) {
    result.dpr += input.extraDamage.amount;
    result.note.push(input.extraDamage.note);
  }
  return result;
}

/** 類型調整的說明（濡溼倍率、毀滅狂怒取最大值），同類型只列一次 */
function typeModNotes(types: string[], mod?: DamageTypeMod): string[] {
  if (!mod) return [];
  const out: string[] = [];
  for (const t of [...new Set(types)]) {
    const m = mod.mult(t);
    if (m !== 1) out.push(`${t}傷害 ×${m === 0.5 ? '½' : m}`);
    if (mod.maxDice(t)) out.push(`${t}傷害骰取最大值`);
  }
  return out;
}

function baseSpellDpr(input: SpellDprInput): DprBreakdown | null {
  const { spell } = input;
  if (!spell.damage || spell.damage.type === '治療') return null;

  const note: string[] = [];
  const baseTerms = parseDice(input.diceOverride ?? spell.damage.dice);
  if (input.diceOverride && input.diceOverride !== spell.damage.dice) {
    note.push(`傷害骰 ${input.diceOverride}`);
  }
  // 混合類型（冰風暴「鈍擊＋寒冷」2d8+4d6）：骰子依序對應類型，分開套用濡溼等調整
  const types = spell.damage.type.split('＋');
  let parts: { terms: DiceTerm[]; type: string }[] =
    types.length > 1 && baseTerms.length === types.length
      ? baseTerms.map((t, i) => ({ terms: [t], type: types[i] }))
      : [{ terms: baseTerms, type: spell.damage.type }];

  // 升環：預設加在第一種類型；upcastAll 每種類型都加；upcastEvery 每幾環加一次
  const upTimes = spell.level > 0 && spell.damage.upcastDice
    ? Math.floor(Math.max(0, input.slotLevel - spell.level) / (spell.damage.upcastEvery ?? 1))
    : 0;
  if (upTimes > 0) {
    const up = parseDice(spell.damage.upcastDice!);
    parts = parts.map((p, idx) =>
      idx === 0 || spell.damage!.upcastAll
        ? { ...p, terms: [...p.terms, ...Array.from({ length: upTimes }, () => up).flat()] }
        : p,
    );
  }

  // 戲法成長：5 級、10 級各 +1 倍骰
  let multiHits = 1; // 多道攻擊（魔能爆光束 / 灼熱射線 / 魔法飛彈）
  if (spell.level === 0) {
    const mult = input.characterLevel >= 10 ? 3 : input.characterLevel >= 5 ? 2 : 1;
    if (spell.id === 'eldritch-blast') {
      multiHits = mult; // 光束數，各自攻擊
      note.push(`${mult} 道光束，各自進行攻擊擲骰`);
    } else if (mult > 1) {
      parts = parts.map((p) => ({ ...p, terms: scaleDice(p.terms, mult) }));
      note.push(`角色 ${input.characterLevel} 級：傷害骰 ×${mult}`);
    }
  }
  if (spell.id === 'scorching-ray') {
    multiHits = 3 + Math.max(0, input.slotLevel - spell.level);
    note.push(`${multiHits} 道射線，各自進行攻擊擲骰`);
  }
  if (spell.rays) {
    multiHits = input.raysOverride ?? spell.rays;
    note.push(`${multiHits} 道射線，各自進行攻擊擲骰`);
  }
  if (spell.id === 'magic-missile') {
    const missiles = 3 + Math.max(0, input.slotLevel - spell.level);
    const avg = missiles * (2.5 + 1); // 每枚 1d4+1
    note.push(`${missiles} 枚飛彈，必定命中`);
    return { dpr: avg, pHit: 1, pCrit: 0, perAttack: avg / missiles, note };
  }

  let avg = 0;
  let diceOnly = 0;
  // 元素導師只看法術的主要傷害類型（遊戲 MainDamageTypeIs）
  const adept = !!input.adeptTypes?.includes(parts[0]?.type ?? '');
  if (adept) note.push(`元素導師：${parts[0].type}傷害骰最低算 2`);
  for (const p of parts) {
    const v = partValue(p.terms, p.type, input.typeMod, adept && p.type === parts[0].type);
    avg += v.avg;
    diceOnly += v.diceOnly;
  }
  note.push(...typeModNotes([...parts.map((p) => p.type), ...(spell.bonusSave ? [spell.bonusSave.type] : [])], input.typeMod));
  // 元素親和：該類型的傷害 + 固定值（濡溼等倍率一併套用）
  const tb = input.typeBonus;
  if (tb && parts.some((p) => p.type === tb.type)) {
    avg += tb.amount * (input.typeMod?.mult(tb.type) ?? 1);
    note.push(`元素親和：${tb.type}傷害 +${tb.amount}`);
  }

  const castMod = spell.addCastingMod ? input.castingMod ?? 0 : 0;
  if (spell.addCastingMod) note.push(`傷害 + 施法關鍵屬性調整值（${castMod >= 0 ? '+' : ''}${castMod}）`);
  const extraFlat = (input.flatBonus ?? 0) + castMod;
  if (spell.attack === 'melee' || spell.attack === 'ranged') {
    const { pHit, pCrit } = hitChances(input.spellAttackBonus, input.targetAC, input.adv, input.critRange ?? 20, input.luck);
    const flat = (spell.id === 'eldritch-blast' ? input.agonizingMod : 0) + extraFlat;
    const hd = parseDice(input.hitDice ?? '');
    let perAttack = pHit * (avg + flat + diceAvg(hd)) + pCrit * (diceOnly + diceOnlyAvg(hd));
    // 梅爾夫強酸箭：未命中仍受一半傷害
    if (spell.missHalf) {
      const miss = (1 - pHit) * (avg + flat) * 0.5;
      perAttack += miss;
      note.push(`未命中仍受一半傷害（期望 +${miss.toFixed(1)}）`);
    }
    // 命中後下回合的持續傷害（隨升環加骰）
    if (spell.hitDot) {
      let dot = parseDice(spell.hitDot);
      if (spell.damage.upcastDice) dot = [...dot, ...Array.from({ length: upTimes }, () => parseDice(spell.damage!.upcastDice!)).flat()];
      const dv = partValue(dot, parts[0].type, input.typeMod).avg;
      perAttack += pHit * dv;
      note.push(`命中後下回合再受 ${dot.map((t) => `${t.count}d${t.faces}`).join('+')}（期望 +${(pHit * dv).toFixed(1)}）`);
    }
    return { dpr: perAttack * multiHits, pHit, pCrit, perAttack, note };
  }

  avg += extraFlat;
  if (spell.attack === 'save') {
    const pFail = saveFail(input.spellDC, input.targetSaveBonus, input.saveDisadvantage);
    const dpr = avg * (pFail + (spell.halfOnSave ? (1 - pFail) * 0.5 : 0));
    if (spell.halfOnSave) note.push('豁免檢定成功仍受半傷');
    return { dpr, pHit: pFail, pCrit: 0, perAttack: dpr, note };
  }

  // auto / none（持續傷害類以單次引發計）
  return { dpr: avg, pHit: 1, pCrit: 0, perAttack: avg, note };
}
