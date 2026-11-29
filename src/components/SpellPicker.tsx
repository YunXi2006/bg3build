import { useState } from 'react';
import type { DerivedCharacter } from '../engine/derive';
import type { CasterInfo } from '../engine/spellRules';
import { useBuildStore, type SpellPick } from '../store/build';
import { SPELLS, SPELL_MAP } from '../data/spells';
import { ABILITY_NAMES, type SpellDef } from '../types';

const EMPTY: SpellPick = { cantrips: [], spells: [] };

const levelLabel = (lv: number) => (lv === 0 ? '戲法' : `${lv} 環`);

export default function SpellPicker({ ch }: { ch: DerivedCharacter }) {
  if (ch.casters.length === 0) return null;
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="text-lg font-semibold text-zinc-100">5. 法術選擇</h2>
      <p className="mb-3 mt-0.5 text-xs text-zinc-600">點擊法術加入或移除，滑鼠移到法術上可看說明。</p>
      <div className="space-y-4">
        {ch.casters.map((c) => (
          <CasterCard
            key={c.classId}
            caster={c}
            known={ch.knownSpells.find((k) => k.classId === c.classId) ?? EMPTY}
          />
        ))}
      </div>
    </section>
  );
}

function CasterCard({ caster, known }: { caster: CasterInfo; known: SpellPick }) {
  const toggleSpell = useBuildStore((s) => s.toggleSpell);
  const levels = [
    ...(caster.cantrips > 0 ? [0] : []),
    ...Array.from({ length: caster.spells > 0 ? caster.maxSpellLevel : 0 }, (_, i) => i + 1),
  ];
  const [tab, setTab] = useState(levels[0] ?? 0);
  const [query, setQuery] = useState('');
  const activeTab = levels.includes(tab) ? tab : levels[0];

  const q = query.trim().toLowerCase();
  const list = SPELLS.filter(
    (s) =>
      s.classes.includes(caster.listClassId) &&
      levels.includes(s.level) &&
      (q
        ? s.name.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)
        : s.level === activeTab),
  );

  const chosen = [...known.cantrips, ...known.spells]
    .map((id) => SPELL_MAP[id])
    .filter((s): s is SpellDef => !!s)
    .sort((a, b) => a.level - b.level);

  const toggle = (s: SpellDef) =>
    toggleSpell(caster.classId, s.level === 0 ? 'cantrips' : 'spells', s.id);

  return (
    <div className="rounded-lg border border-zinc-800/70 bg-zinc-900/50 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-amber-200">
          {caster.className} {caster.level}
        </span>
        <span className="text-xs text-zinc-500">
          {caster.mode === 'known' ? '已知法術（升級時習得）' : '準備法術（長休後可更換）'}・
          {ABILITY_NAMES[caster.ability]}・最高 {caster.maxSpellLevel} 環
        </span>
      </div>

      <div className="mt-1.5 flex flex-wrap gap-3 text-sm">
        {caster.cantrips > 0 && <Counter label="戲法" n={known.cantrips.length} max={caster.cantrips} />}
        {caster.spells > 0 && (
          <Counter
            label={caster.mode === 'known' ? '法術' : '準備法術'}
            n={known.spells.length}
            max={caster.spells}
          />
        )}
      </div>
      {caster.note && <p className="mt-1 text-xs text-zinc-600">{caster.note}</p>}

      {/* 已選 */}
      {chosen.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {chosen.map((s) => (
            <button
              key={s.id}
              onClick={() => toggle(s)}
              title={`${s.desc}（點擊移除）`}
              className="rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-200 hover:bg-red-500/20 hover:text-red-200"
            >
              <span className="text-amber-400/60">{levelLabel(s.level)}</span> {s.name} ×
            </button>
          ))}
        </div>
      )}

      {/* 環位分頁 + 搜尋 */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {levels.map((lv) => (
          <button
            key={lv}
            onClick={() => {
              setTab(lv);
              setQuery('');
            }}
            className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
              !q && activeTab === lv
                ? 'bg-sky-500/20 text-sky-200'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {levelLabel(lv)}
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋法術…"
          className="ml-auto w-32 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
        />
      </div>

      {/* 法術清單 */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {list.map((s) => {
          const isCantrip = s.level === 0;
          const on = (isCantrip ? known.cantrips : known.spells).includes(s.id);
          const full = isCantrip
            ? known.cantrips.length >= caster.cantrips
            : known.spells.length >= caster.spells;
          const disabled = !on && full;
          return (
            <button
              key={s.id}
              onClick={() => toggle(s)}
              disabled={disabled}
              title={`${s.desc}${s.damage ? `（${s.damage.dice} ${s.damage.type}）` : ''}`}
              className={`rounded-md px-2 py-1 text-xs transition-colors ${
                on
                  ? 'bg-amber-500/25 text-amber-200'
                  : disabled
                    ? 'cursor-not-allowed bg-zinc-800/40 text-zinc-600'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {q && <span className="text-zinc-500">{levelLabel(s.level)} </span>}
              {s.name}
              {s.damage && s.damage.type !== '治療' && (
                <span className="ml-1 text-red-300/70">{s.damage.dice}</span>
              )}
              {s.concentration && <span className="ml-1 text-violet-300/70">專</span>}
            </button>
          );
        })}
        {list.length === 0 && <span className="text-xs text-zinc-600">沒有符合的法術。</span>}
      </div>
    </div>
  );
}

function Counter({ label, n, max }: { label: string; n: number; max: number }) {
  const color = n > max ? 'text-red-400' : n === max ? 'text-emerald-400' : 'text-zinc-400';
  return (
    <span className={color}>
      {label} {n} / {max}
    </span>
  );
}
