import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DerivedCharacter } from '../engine/derive';
import type { BuildState } from './build';
import { RACE_MAP } from '../data/races';
import { CLASS_MAP } from '../data/classes';

/** 比較用的分類色（dataviz 參考調色盤的深色版，已在深色底驗證色盲可分辨） */
export const COMPARE_COLORS = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c'];
export const MAX_COMPARE = COMPARE_COLORS.length;

/** 目標 AC 10~22 */
export const COMPARE_AC = Array.from({ length: 13 }, (_, i) => 10 + i);

/**
 * 比較的種類：dpr = 傷害輸出對目標 AC；taken-attack = 每回合承傷對敵人命中加值；
 * taken-save = 每回合承傷對法術豁免 DC。不同種類各自比較、各自計數。
 */
export type CompareKind = 'dpr' | 'taken-attack' | 'taken-save';
export const COMPARE_X: Record<CompareKind, number[]> = {
  dpr: COMPARE_AC,
  'taken-attack': Array.from({ length: 14 }, (_, i) => i + 2), // 敵人命中 +2 ~ +15
  'taken-save': Array.from({ length: 13 }, (_, i) => i + 10), // DC 10 ~ 22
};
/** 圖例上顯示數值的參考點：AC 15、敵人命中 +7、DC 15 */
export const COMPARE_REF: Record<CompareKind, number> = { dpr: 15, 'taken-attack': 7, 'taken-save': 15 };

/** 比較項目的預設名稱：種族＋職業等級 */
export function compareName(ch: DerivedCharacter, build: BuildState): string {
  const race = build.raceId ? RACE_MAP[build.raceId]?.name : undefined;
  const classes = ch.classLevels.map((c) => `${CLASS_MAP[c.classId]?.name ?? c.classId} ${c.level}`).join('／');
  return [race, classes].filter(Boolean).join(' ');
}

export interface CompareEntry {
  id: string;
  /** 顯示名稱（可改） */
  name: string;
  /** 設定摘要：武器／法術與開啟的選項 */
  detail: string;
  /** 色槽（建立時決定，刪除其他項目不會改變） */
  slot: number;
  /** 種類（舊資料沒有這欄 = dpr） */
  kind?: CompareKind;
  /** 對應 COMPARE_X[kind] 的數值：DPR，或每回合承傷 */
  dpr: number[];
  /** 承傷比較：有效 HP（算撐幾回合用） */
  ehp?: number;
  /** 分享連結代碼，可載回 Build */
  code: string;
}

interface CompareState {
  entries: CompareEntry[];
  add: (e: Omit<CompareEntry, 'id' | 'slot'>) => boolean;
  remove: (id: string) => void;
  rename: (id: string, name: string) => void;
  clear: (kind?: CompareKind) => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      entries: [],
      add: (e) => {
        const kind = e.kind ?? 'dpr';
        const all = get().entries;
        const entries = all.filter((x) => (x.kind ?? 'dpr') === kind);
        if (entries.length >= MAX_COMPARE) return false;
        const used = new Set(entries.map((x) => x.slot));
        const slot = COMPARE_COLORS.findIndex((_, i) => !used.has(i));
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        set({ entries: [...all, { ...e, id, slot }] });
        return true;
      },
      remove: (id) => set((s) => ({ entries: s.entries.filter((x) => x.id !== id) })),
      rename: (id, name) =>
        set((s) => ({ entries: s.entries.map((x) => (x.id === id ? { ...x, name } : x)) })),
      clear: (kind?: CompareKind) =>
        set((s) => ({ entries: kind ? s.entries.filter((x) => (x.kind ?? 'dpr') !== kind) : [] })),
    }),
    { name: 'bg3build-compare' },
  ),
);
