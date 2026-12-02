import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** 比較用的分類色（dataviz 參考調色盤的深色版，已在深色底驗證色盲可分辨） */
export const COMPARE_COLORS = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c'];
export const MAX_COMPARE = COMPARE_COLORS.length;

/** 目標 AC 10~22 */
export const COMPARE_AC = Array.from({ length: 13 }, (_, i) => 10 + i);

export interface CompareEntry {
  id: string;
  /** 顯示名稱（可改） */
  name: string;
  /** 設定摘要：武器／法術與開啟的選項 */
  detail: string;
  /** 色槽（建立時決定，刪除其他項目不會改變） */
  slot: number;
  /** 對應 COMPARE_AC 的 DPR */
  dpr: number[];
  /** 分享連結代碼，可載回 Build */
  code: string;
}

interface CompareState {
  entries: CompareEntry[];
  add: (e: Omit<CompareEntry, 'id' | 'slot'>) => boolean;
  remove: (id: string) => void;
  rename: (id: string, name: string) => void;
  clear: () => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      entries: [],
      add: (e) => {
        const { entries } = get();
        if (entries.length >= MAX_COMPARE) return false;
        const used = new Set(entries.map((x) => x.slot));
        const slot = COMPARE_COLORS.findIndex((_, i) => !used.has(i));
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        set({ entries: [...entries, { ...e, id, slot }] });
        return true;
      },
      remove: (id) => set((s) => ({ entries: s.entries.filter((x) => x.id !== id) })),
      rename: (id, name) =>
        set((s) => ({ entries: s.entries.map((x) => (x.id === id ? { ...x, name } : x)) })),
      clear: () => set({ entries: [] }),
    }),
    { name: 'bg3build-compare' },
  ),
);
