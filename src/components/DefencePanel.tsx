import type { DerivedCharacter } from '../engine/derive';
import { ABILITY_NAMES } from '../types';
import { COND_NAMES, DAMAGE_TYPES, type DefenceTrait, type ResistanceEntry, type TraitKind } from '../engine/defence';

const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

const KIND_NAMES: Record<TraitKind, string> = {
  reduce: '減傷與閃避',
  save: '豁免相關',
  status: '狀態免疫',
  temphp: '臨時生命值',
  death: '倒地保護',
  other: '其他',
};
const KIND_ORDER: TraitKind[] = ['reduce', 'save', 'status', 'temphp', 'death', 'other'];

function resistLabel(r: ResistanceEntry) {
  const word = r.immune ? '免疫' : '抗性';
  if (r.types.length === 0) return `任選一種${word}`;
  if (r.types.length === DAMAGE_TYPES.length) return `全部傷害${word}`;
  return `${r.types.join('、')}${word}`;
}

function CondBadge({ cond }: { cond?: DefenceTrait['cond'] }) {
  if (!cond) return null;
  return <span className="ml-1 rounded bg-zinc-700/70 px-1 text-[10px] text-zinc-400">{COND_NAMES[cond]}</span>;
}

export default function DefencePanel({ ch }: { ch: DerivedCharacter }) {
  const d = ch.defence;
  if (ch.totalLevel === 0) return null;
  const grouped = KIND_ORDER.map((k) => [k, d.traits.filter((t) => t.kind === k)] as const).filter(([, l]) => l.length > 0);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-zinc-100">防禦</span>
        <span className="text-[11px] text-zinc-500">
          <span className="text-emerald-400">●</span> 擅長　<span className="text-sky-300">優</span> 優勢
        </span>
      </div>

      {/* 豁免檢定 */}
      <div className="grid grid-cols-3 gap-1 text-center">
        {d.saves.map((s) => {
          const title = [
            s.breakdown,
            ...s.advantage.map((a) => `優勢：${a}`),
            ...s.condAdvantage.map((a) => `優勢（${COND_NAMES[a.cond]}）：${a.source}`),
            ...s.disadvantage.map((a) => `劣勢：${a}`),
          ].join('\n');
          const adv = s.advantage.length > 0;
          const dis = s.disadvantage.length > 0;
          return (
            <div key={s.ability} title={title} className="cursor-help rounded bg-zinc-800/80 py-1">
              <div className="text-[10px] text-zinc-500">
                {s.proficient && <span className="text-emerald-400">● </span>}
                {ABILITY_NAMES[s.ability]}豁免
              </div>
              <div className={`text-sm font-semibold ${s.proficient ? 'text-emerald-300' : 'text-zinc-200'}`}>
                {fmt(s.bonus)}
                {s.die > 0 && <span className="text-[10px] font-normal text-zinc-400">+1d{s.die}</span>}
                {adv && !dis && <span className="ml-1 text-[10px] font-normal text-sky-300">優</span>}
                {dis && !adv && <span className="ml-1 text-[10px] font-normal text-rose-300">劣</span>}
                {!adv && !dis && s.condAdvantage.length > 0 && (
                  <span className="ml-1 text-[10px] font-normal text-sky-300/50">優*</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {d.saves.some((s) => s.advantage.length === 0 && s.condAdvantage.length > 0) && (
        <div className="mt-1 text-[11px] text-zinc-600">優* = 有條件的優勢（滑鼠移上去看條件）</div>
      )}

      {/* 抗性與免疫 */}
      <div className="mt-3">
        <div className="mb-1 text-xs font-semibold text-amber-300/80">抗性與免疫</div>
        {d.resistances.length === 0 ? (
          <div className="text-xs text-zinc-600">沒有傷害抗性</div>
        ) : (
          <div className="flex flex-wrap gap-1">
            {d.resistances.map((r, i) => (
              <span
                key={i}
                title={r.note}
                className={`rounded px-1.5 py-0.5 text-xs ${
                  r.cond || r.note
                    ? 'border border-zinc-700 text-zinc-400'
                    : r.immune
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-sky-500/15 text-sky-200'
                } ${r.note ? 'cursor-help' : ''}`}
              >
                {resistLabel(r)}
                <span className="text-zinc-500">（{r.source}）</span>
                <CondBadge cond={r.cond} />
                {r.note && <span className="ml-1 text-[10px] text-zinc-500">{r.note}</span>}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 其他防禦特性 */}
      {grouped.map(([kind, list]) => (
        <div key={kind} className="mt-3">
          <div className="mb-1 text-xs font-semibold text-amber-300/80">{KIND_NAMES[kind]}</div>
          <ul className="space-y-0.5">
            {list.map((t, i) => (
              <li key={i} className="text-xs text-zinc-400">
                <span className="text-zinc-200">{t.name}</span>
                <CondBadge cond={t.cond} />：{t.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
