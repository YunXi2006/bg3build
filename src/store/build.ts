import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AbilityKey } from '../types';
import type { PactBoonId } from '../data/pactBoons';

/** 單一等級的選擇 */
export interface LevelChoice {
  classId: string;
  /** 達到子職業等級時選擇 */
  subclassId?: string;
  /** 專長等級時選擇 */
  featId?: string;
  /** 選了「屬性提升」時的兩個 +1（可同屬性 = +2） */
  asi?: [AbilityKey, AbilityKey];
  /** 魔導士 3 級的魔契恩澤 */
  pactBoon?: PactBoonId;
  /** 半屬性專長選擇的 +1 屬性 */
  featAbility?: AbilityKey;
  /** 元素導師選擇的元素（強酸、寒冷、火焰、閃電、雷鳴） */
  featElement?: string;
  /** 武器大師選擇的四種武器（weapons 的 id） */
  featWeapons?: string[];
  /** 戰技專家選擇的兩個戰技（classPassives 的 man-*） */
  featManoeuvres?: string[];
}

export interface SpellPick {
  cantrips: string[];
  /** 習得法術，或（準備型施法者）準備的法術 */
  spells: string[];
  /** 法師的法術書；舊資料沒有時視同 spells */
  book?: string[];
}

/** 裝備（影響 AC） */
export interface Equipment {
  armourId?: string;
  /** 護甲魔法加值 +0~+3 */
  armourBonus?: number;
  shield?: boolean;
  /** 盾牌魔法加值 +0~+2 */
  shieldBonus?: number;
  /** 防禦戰鬥風格（著甲時 AC +1） */
  defence?: boolean;
  /** 魔法護甲（法術）：未著甲時 AC = 13 + 敏捷 */
  mageArmour?: boolean;
  /** 具名護甲（data/items 的 id）；有選時取代 armourId／armourBonus */
  body?: string;
  /** 具名盾牌；有選時取代 shield／shieldBonus */
  offhand?: string;
  /** 其他欄位的物品（data/items 的 id）；weapon = 主手 */
  weapon?: string;
  ranged?: string;
  head?: string;
  cloak?: string;
  hands?: string;
  feet?: string;
  neck?: string;
  ring1?: string;
  ring2?: string;
  elixir?: string;
  /** 失落之鏡 +2 的屬性 */
  mirror?: AbilityKey;
}

export interface BuildState {
  raceId?: string;
  subraceId?: string;
  backgroundId?: string;
  /** Point Buy 基礎值（8~15） */
  abilities: Record<AbilityKey, number>;
  /** BG3 自由分配的 +2 / +1 */
  bonus2?: AbilityKey;
  bonus1?: AbilityKey;
  /** 首職業選擇的技能擅長 */
  skillIds: string[];
  levels: LevelChoice[];
  /** 各施法職業選的戲法與法術（key = classId） */
  spellPicks: Record<string, SpellPick>;
  /** 子職業選擇（死亡領域戲法、魔法秘密、大地類型…），key 見 engine/grants */
  subclassChoices: Record<string, string[]>;
  /** 舊存檔沒有此欄位 */
  equipment?: Equipment;

  setRace: (raceId?: string, subraceId?: string) => void;
  setSubrace: (subraceId?: string) => void;
  setBackground: (backgroundId?: string) => void;
  setAbility: (key: AbilityKey, value: number) => void;
  setBonus2: (key?: AbilityKey) => void;
  setBonus1: (key?: AbilityKey) => void;
  toggleSkill: (skillId: string, max: number) => void;
  addLevel: (classId: string) => void;
  removeLastLevel: () => void;
  updateLevel: (index: number, patch: Partial<LevelChoice>) => void;
  toggleSpell: (classId: string, kind: keyof SpellPick, spellId: string) => void;
  setChoice: (key: string, values: string[]) => void;
  setEquipment: (patch: Partial<Equipment>) => void;
  /** 由分享連結載入完整 Build */
  load: (s: {
    raceId?: string; subraceId?: string; backgroundId?: string;
    abilities: Record<AbilityKey, number>;
    bonus2?: AbilityKey; bonus1?: AbilityKey;
    skillIds: string[]; levels: LevelChoice[];
    spellPicks?: Record<string, SpellPick>;
    subclassChoices?: Record<string, string[]>;
    equipment?: Equipment;
  }) => void;
  reset: () => void;
}

export const DEFAULT_ABILITIES: Record<AbilityKey, number> = {
  STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8,
};

/** Point Buy 單點成本（從 8 到該值的總成本） */
export const POINT_BUY_COST: Record<number, number> = {
  8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9,
};

export const POINT_BUY_TOTAL = 27;

export function pointsSpent(abilities: Record<AbilityKey, number>): number {
  return Object.values(abilities).reduce((sum, v) => sum + (POINT_BUY_COST[v] ?? 0), 0);
}

export const useBuildStore = create<BuildState>()(
  persist(
    (set) => ({
      abilities: { ...DEFAULT_ABILITIES },
      skillIds: [],
      levels: [],
      spellPicks: {},
      subclassChoices: {},

      setRace: (raceId, subraceId) => set({ raceId, subraceId }),
      setSubrace: (subraceId) => set({ subraceId }),
      setBackground: (backgroundId) => set({ backgroundId }),
      setAbility: (key, value) =>
        set((s) => {
          const v = Math.max(8, Math.min(15, value));
          const next = { ...s.abilities, [key]: v };
          if (pointsSpent(next) > POINT_BUY_TOTAL) return s;
          return { abilities: next };
        }),
      setBonus2: (key) => set((s) => ({ bonus2: key, bonus1: s.bonus1 === key ? undefined : s.bonus1 })),
      setBonus1: (key) => set((s) => ({ bonus1: key, bonus2: s.bonus2 === key ? undefined : s.bonus2 })),
      toggleSkill: (skillId, max) =>
        set((s) => {
          if (s.skillIds.includes(skillId)) {
            return { skillIds: s.skillIds.filter((x) => x !== skillId) };
          }
          if (s.skillIds.length >= max) return s;
          return { skillIds: [...s.skillIds, skillId] };
        }),
      addLevel: (classId) =>
        set((s) => (s.levels.length >= 12 ? s : { levels: [...s.levels, { classId }] })),
      removeLastLevel: () => set((s) => ({ levels: s.levels.slice(0, -1) })),
      updateLevel: (index, patch) =>
        set((s) => ({
          levels: s.levels.map((lv, i) => (i === index ? { ...lv, ...patch } : lv)),
        })),
      toggleSpell: (classId, kind, spellId) =>
        set((s) => {
          const cur = s.spellPicks[classId] ?? { cantrips: [], spells: [] };
          const list = kind === 'book' ? cur.book ?? cur.spells : cur[kind];
          const removing = list.includes(spellId);
          const nextList = removing ? list.filter((x) => x !== spellId) : [...list, spellId];
          const next: SpellPick = { ...cur, [kind]: nextList };
          // 從法術書移除的法術也不能再準備
          if (kind === 'book' && removing) next.spells = cur.spells.filter((x) => x !== spellId);
          return { spellPicks: { ...s.spellPicks, [classId]: next } };
        }),
      setChoice: (key, values) =>
        set((s) => ({ subclassChoices: { ...s.subclassChoices, [key]: values } })),
      setEquipment: (patch) => set((s) => ({ equipment: { ...s.equipment, ...patch } })),
      load: (s) =>
        set({
          spellPicks: s.spellPicks ?? {},
          subclassChoices: s.subclassChoices ?? {},
          equipment: s.equipment ?? {},
          raceId: s.raceId,
          subraceId: s.subraceId,
          backgroundId: s.backgroundId,
          abilities: { ...s.abilities },
          bonus2: s.bonus2,
          bonus1: s.bonus1,
          skillIds: [...s.skillIds],
          levels: [...s.levels],
        }),
      reset: () =>
        set({
          raceId: undefined,
          subraceId: undefined,
          backgroundId: undefined,
          abilities: { ...DEFAULT_ABILITIES },
          bonus2: undefined,
          bonus1: undefined,
          skillIds: [],
          levels: [],
          spellPicks: {},
          subclassChoices: {},
          equipment: {},
        }),
    }),
    { name: 'bg3build' },
  ),
);
