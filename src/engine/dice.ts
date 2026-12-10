// 骰子字串解析與期望值計算
// 支援格式："8d6"、"3d4+3"、"2d8+4d6"、"10d6+40"、"5"（固定值）

export interface DiceTerm {
  count: number;
  faces: number; // 0 = 固定值（count 即數值）
}

export function parseDice(expr: string): DiceTerm[] {
  const terms: DiceTerm[] = [];
  for (const raw of expr.split('+')) {
    const part = raw.trim();
    if (!part) continue;
    const m = part.match(/^(\d+)d(\d+)$/);
    if (m) {
      terms.push({ count: Number(m[1]), faces: Number(m[2]) });
    } else if (/^\d+$/.test(part)) {
      terms.push({ count: Number(part), faces: 0 });
    }
  }
  return terms;
}

/**
 * 單顆骰的期望值
 * rerollLow = 巨武器戰鬥（1、2 重擲一次，採用新結果）
 * savage = 兇蠻打手（每顆骰擲兩次取較高，遊戲 Reroll(MeleeWeaponDamage,20,false)）；
 *   數字 = 擲出不超過這個值才重擲、取較高（備戰：遊戲 Reroll(Damage, 9, false)）
 */
function dieAvg(faces: number, rerollLow = false, savage: boolean | number = false): number {
  if (typeof savage === 'number' && savage < faces) {
    // 先擲一次；不超過門檻就再擲一次取較高
    const p = Array.from({ length: faces }, (_, i) =>
      rerollLow && faces >= 3 ? (i < 2 ? 0 : 1 / faces) + 2 / faces / faces : 1 / faces,
    );
    let e = 0;
    p.forEach((pk, i) => {
      const k = i + 1;
      if (k > savage) e += pk * k;
      else e += pk * p.reduce((s, pj, j) => s + pj * Math.max(k, j + 1), 0);
    });
    return e;
  }
  if (!savage) {
    const base = (faces + 1) / 2;
    if (!rerollLow || faces < 3) return base;
    // 擲出 1 或 2 時重擲一次：E' = E + (2/d) * (E - 1.5)
    return base + (2 / faces) * (base - 1.5);
  }
  // 單骰分布（含巨武器戰鬥重擲），再取兩次中較高者：E = Σ k·(F(k)² − F(k−1)²)
  const p = Array.from({ length: faces }, (_, i) =>
    rerollLow && faces >= 3 ? (i < 2 ? 0 : 1 / faces) + 2 / faces / faces : 1 / faces,
  );
  let cdf = 0;
  let e = 0;
  p.forEach((pk, i) => {
    const next = cdf + pk;
    e += (i + 1) * (next * next - cdf * cdf);
    cdf = next;
  });
  return e;
}

/** 期望值（含固定值） */
export function diceAvg(terms: DiceTerm[], rerollLow = false, savage: boolean | number = false): number {
  return terms.reduce(
    (sum, t) => sum + (t.faces === 0 ? t.count : t.count * dieAvg(t.faces, rerollLow, savage)),
    0,
  );
}

/** 僅骰子部分的期望值（致命一擊時加倍的部分，不含固定值） */
export function diceOnlyAvg(terms: DiceTerm[], rerollLow = false, savage: boolean | number = false): number {
  return terms.reduce(
    (sum, t) => sum + (t.faces === 0 ? 0 : t.count * dieAvg(t.faces, rerollLow, savage)),
    0,
  );
}

/** 第一顆骰的單骰期望（兇蠻致命一擊／兇蠻打擊加一顆武器骰用） */
export function firstDieAvg(terms: DiceTerm[], rerollLow = false, savage: boolean | number = false): number {
  const t = terms.find((x) => x.faces > 0);
  return t ? dieAvg(t.faces, rerollLow, savage) : 0;
}

/** 把骰子數乘上倍率（戲法 5／10 級成長） */
export function scaleDice(terms: DiceTerm[], mult: number): DiceTerm[] {
  return terms.map((t) => (t.faces === 0 ? t : { ...t, count: t.count * mult }));
}

export function addDice(a: DiceTerm[], b: DiceTerm[]): DiceTerm[] {
  return [...a, ...b];
}

export function formatDice(terms: DiceTerm[]): string {
  return terms
    .map((t) => (t.faces === 0 ? `${t.count}` : `${t.count}d${t.faces}`))
    .join('+');
}
