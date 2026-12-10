// 裝備對攻擊的效果：致命一擊範圍、附加傷害、條件傷害（DPR 面板用）
import type { AbilityKey } from '../types';
import type { ItemDamage, ItemDef } from '../data/items';
import { parseDice, diceAvg } from './dice';
import type { AdvState } from './dpr';

export interface GearAttackEffects {
  /** 致命一擊門檻降低多少（19 即觸發 = 1） */
  critBonus: number;
  /** 每次命中的附加傷害骰（致命一擊加倍） */
  perHitDice: string[];
  /** 每次命中的固定傷害 */
  flat: number;
  /** 只在致命一擊時的附加傷害（期望值） */
  critOnly: number;
  attackBonus: number;
  /** 已計入的效果說明 */
  applied: string[];
  /** 需要使用者判斷的條件傷害（可開關） */
  conditional: { key: string; label: string; on: boolean }[];
}

const isSpellOnly = (d: ItemDamage) => d.cond === '戲法' || !!d.cond?.startsWith('法術');
const dmgText = (d: ItemDamage) => `+${d.dice === 'STR' ? '力量' : d.dice === 'CHA' ? '魅力' : d.dice}${d.type ? ` ${d.type}` : ''}`;

/**
 * weaponItem = 這次攻擊用的具名武器（沒有 = 一般武器或徒手）；worn = 身上其他非武器的物品。
 * 身上物品的附加傷害只算武器攻擊，條件寫明「徒手」才算徒手；條件含「近戰」則遠程不算。
 * 「具優勢的攻擊」依目前的優劣勢自動判斷；其他條件（目標生命值 50% 以下、目標恐慌…）由開關決定。
 */
export function gearAttackEffects(
  worn: ItemDef[],
  weaponItem: ItemDef | undefined,
  opts: {
    unarmed: boolean;
    ranged: boolean;
    mods: Record<AbilityKey, number>;
    profBonus: number;
    adv: AdvState;
    condOn: Record<string, boolean>;
  },
): GearAttackEffects {
  const r: GearAttackEffects = { critBonus: 0, perHitDice: [], flat: 0, critOnly: 0, attackBonus: 0, applied: [], conditional: [] };
  const sources = [...worn, ...(weaponItem ? [weaponItem] : [])];
  for (const item of sources) {
    if (item.critRange) {
      r.critBonus += item.critRange;
      r.applied.push(`${item.name}：致命一擊範圍 +${item.critRange}`);
    }
    // 致命一擊（遊戲 MAG_TheDeadShot_Passive）：沒有劣勢時遠程武器攻擊再加一次擅長加值
    if (item.id === 'the-dead-shot' && item === weaponItem && opts.adv !== 'dis') {
      r.attackBonus += opts.profBonus;
      r.applied.push(`${item.name}：沒有劣勢，命中 +${opts.profBonus}`);
    }
    (item.damage ?? []).forEach((d, i) => {
      if (isSpellOnly(d)) return;
      const isWorn = item !== weaponItem;
      if (isWorn && opts.unarmed && !d.cond?.includes('徒手')) return;
      if (d.cond?.includes('近戰') && opts.ranged) return;
      const key = `${item.id}:${i}`;
      let on = true;
      if (d.cond === '具優勢的攻擊') on = opts.adv === 'adv';
      // 只加在徒手攻擊（遊戲 CharacterUnarmedDamage）：依攻擊方式自動判斷，不需開關
      else if (d.cond === '徒手攻擊') on = opts.unarmed;
      else if (d.cond && d.cond !== '致命一擊') {
        on = !!opts.condOn[key];
        r.conditional.push({ key, label: `${item.name}：${d.cond} ${dmgText(d)}`, on });
      }
      if (!on) return;
      if (d.cond === '致命一擊') {
        r.critOnly += diceAvg(parseDice(d.dice));
        r.applied.push(`${item.name}：致命一擊時 ${dmgText(d)}`);
        return;
      }
      if (d.dice === 'STR') r.flat += Math.max(1, opts.mods.STR);
      else if (d.dice === 'CHA') r.flat += opts.mods.CHA;
      else if (/^\d+$/.test(d.dice)) r.flat += Number(d.dice);
      else r.perHitDice.push(d.dice);
      r.applied.push(`${item.name}${d.cond ? `（${d.cond}）` : ''}：每次命中 ${dmgText(d)}`);
    });
  }
  return r;
}

/** 裝備對法術的效果：威能長袍（戲法傷害 + 魅力）、法威手套（法術攻擊 −5、+1d8） */
export function gearSpellEffects(worn: ItemDef[], mods: Record<AbilityKey, number>) {
  let cantripFlat = 0;
  let cantripSource = '';
  let spellmight: string | undefined;
  for (const item of worn) {
    for (const d of item.damage ?? []) {
      if (d.cond === '戲法') {
        cantripFlat += d.dice === 'CHA' ? mods.CHA : Number(d.dice) || 0;
        cantripSource = item.name;
      } else if (d.cond?.startsWith('法術攻擊')) {
        spellmight = item.name;
      }
    }
  }
  return { cantripFlat, cantripSource, spellmight };
}
