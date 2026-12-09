// Build 狀態 ↔ 分享連結的序列化

import type { AbilityKey } from '../types';
import type { BuildState, Equipment, LevelChoice, SpellPick } from './build';
import { ITEM_MAP, type ItemSlot } from '../data/items';

const ABILITY_ORDER: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

interface ShareData {
  r?: string;
  sr?: string;
  bg?: string;
  ab: number[];
  b2?: AbilityKey;
  b1?: AbilityKey;
  sk: string[];
  lv: LevelChoice[];
  /** 法術選擇：classId → [戲法, 法術, 法術書] */
  sp?: Record<string, [string[], string[]] | [string[], string[], string[]]>;
  /** 子職業選擇 */
  sc?: Record<string, string[]>;
  /** 裝備 */
  eq?: Equipment;
}

export type SharableBuild = Pick<
  BuildState,
  'raceId' | 'subraceId' | 'backgroundId' | 'abilities' | 'bonus2' | 'bonus1' | 'skillIds' | 'levels'
> & { spellPicks?: Record<string, SpellPick>; subclassChoices?: Record<string, string[]>; equipment?: Equipment };

export function encodeBuild(s: SharableBuild): string {
  const data: ShareData = {
    r: s.raceId,
    sr: s.subraceId,
    bg: s.backgroundId,
    ab: ABILITY_ORDER.map((k) => s.abilities[k]),
    b2: s.bonus2,
    b1: s.bonus1,
    sk: s.skillIds,
    lv: s.levels,
  };
  const sp: NonNullable<ShareData['sp']> = {};
  for (const [cls, pick] of Object.entries(s.spellPicks ?? {})) {
    if (pick.book) sp[cls] = [pick.cantrips, pick.spells, pick.book];
    else if (pick.cantrips.length || pick.spells.length) sp[cls] = [pick.cantrips, pick.spells];
  }
  if (Object.keys(sp).length) data.sp = sp;
  const sc = Object.fromEntries(
    Object.entries(s.subclassChoices ?? {}).filter(([, v]) => v.length > 0),
  );
  if (Object.keys(sc).length) data.sc = sc;
  const eq = Object.fromEntries(
    Object.entries(s.equipment ?? {}).filter(([, v]) => v !== undefined && v !== false && v !== 0),
  ) as Equipment;
  if (Object.keys(eq).length) data.eq = eq;
  const json = JSON.stringify(data);
  // UTF-8 安全的 base64（URL 友善字元）
  return btoa(String.fromCharCode(...new TextEncoder().encode(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function decodeBuild(code: string): SharableBuild | null {
  try {
    const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes)) as ShareData;
    if (!Array.isArray(data.ab) || data.ab.length !== 6 || !Array.isArray(data.lv)) return null;
    const abilities = Object.fromEntries(
      ABILITY_ORDER.map((k, i) => [k, clampScore(data.ab[i])]),
    ) as Record<AbilityKey, number>;
    return {
      raceId: data.r,
      subraceId: data.sr,
      backgroundId: data.bg,
      abilities,
      bonus2: data.b2,
      bonus1: data.b1,
      skillIds: Array.isArray(data.sk) ? data.sk.filter((x) => typeof x === 'string') : [],
      levels: data.lv
        .filter((l) => l && typeof l.classId === 'string')
        .slice(0, 12),
      spellPicks: decodeSpellPicks(data.sp),
      subclassChoices: decodeChoices(data.sc),
      equipment: decodeEquipment(data.eq),
    };
  } catch {
    return null;
  }
}

function decodeSpellPicks(sp: unknown): Record<string, SpellPick> {
  const out: Record<string, SpellPick> = {};
  if (!sp || typeof sp !== 'object') return out;
  const strings = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  for (const [cls, pair] of Object.entries(sp as Record<string, unknown>)) {
    if (!Array.isArray(pair)) continue;
    out[cls] = {
      cantrips: strings(pair[0]),
      spells: strings(pair[1]),
      ...(Array.isArray(pair[2]) ? { book: strings(pair[2]) } : {}),
    };
  }
  return out;
}

function decodeChoices(sc: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!sc || typeof sc !== 'object') return out;
  for (const [k, v] of Object.entries(sc as Record<string, unknown>)) {
    if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === 'string');
  }
  return out;
}

const item = (v: unknown, slot: ItemSlot) =>
  typeof v === 'string' && ITEM_MAP[v]?.slot === slot ? v : undefined;

function decodeEquipment(eq: unknown): Equipment {
  if (!eq || typeof eq !== 'object') return {};
  const e = eq as Record<string, unknown>;
  const num = (v: unknown, max: number) =>
    typeof v === 'number' ? Math.max(0, Math.min(max, Math.round(v))) : undefined;
  return {
    armourId: typeof e.armourId === 'string' ? e.armourId : undefined,
    armourBonus: num(e.armourBonus, 3),
    shield: e.shield === true,
    shieldBonus: num(e.shieldBonus, 2),
    defence: e.defence === true,
    mageArmour: e.mageArmour === true,
    body: item(e.body, 'body'),
    offhand: item(e.offhand, 'offhand'),
    weapon: item(e.weapon, 'weapon'),
    ranged: item(e.ranged, 'ranged'),
    head: item(e.head, 'head'),
    cloak: item(e.cloak, 'cloak'),
    hands: item(e.hands, 'hands'),
    feet: item(e.feet, 'feet'),
    neck: item(e.neck, 'neck'),
    ring1: item(e.ring1, 'ring'),
    ring2: item(e.ring2, 'ring'),
    elixir: item(e.elixir, 'elixir'),
    mirror: ABILITY_ORDER.includes(e.mirror as AbilityKey) ? (e.mirror as AbilityKey) : undefined,
  };
}

function clampScore(n: unknown): number {
  const v = typeof n === 'number' ? n : 8;
  return Math.max(8, Math.min(15, Math.round(v)));
}
