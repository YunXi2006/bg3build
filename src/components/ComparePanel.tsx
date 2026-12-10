import { useMemo, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useCompareStore, COMPARE_X, COMPARE_REF, COMPARE_COLORS, type CompareKind } from '../store/compare';
import { useBuildStore } from '../store/build';
import { decodeBuild } from '../store/share';

const CURRENT_KEY = '__current';
const CURRENT_COLOR = '#a1a1aa';

const TITLE: Record<CompareKind, string> = {
  dpr: 'Build 比較（DPR 對目標 AC）',
  'taken-attack': 'Build 比較（承傷／敵人命中）',
  'taken-save': 'Build 比較（承傷／豁免 DC）',
};
const X_LABEL: Record<CompareKind, string> = { dpr: '目標 AC', 'taken-attack': '敵人命中加值', 'taken-save': '法術豁免 DC' };
const X_TEXT: Record<CompareKind, (x: number) => string> = {
  dpr: (x) => `AC ${x}`,
  'taken-attack': (x) => `命中 +${x}`,
  'taken-save': (x) => `DC ${x}`,
};
const NOTE: Record<CompareKind, string> = {
  dpr: '曲線是加入當下的 Build 與 DPR 設定；豁免型法術以當時的目標豁免加值計，在各 AC 為定值。',
  'taken-attack': '曲線是加入當下的 Build、敵人與防禦設定；撐幾回合 = 有效 HP ÷ 每回合承傷。',
  'taken-save': '曲線是加入當下的 Build、敵人與防禦設定；撐幾回合 = 有效 HP ÷ 每回合承傷。',
};
type Metric = 'value' | 'rounds';

/** 多個 Build 的曲線並排比較：DPR 對目標 AC，或承傷對敵人命中／豁免 DC */
export default function ComparePanel({ current, kind = 'dpr', currentEhp }: {
  current: number[] | null;
  kind?: CompareKind;
  currentEhp?: number;
}) {
  const { entries: all, remove, rename, clear } = useCompareStore();
  const entries = useMemo(() => all.filter((e) => (e.kind ?? 'dpr') === kind), [all, kind]);
  const [showTable, setShowTable] = useState(false);
  const [metric, setMetric] = useState<Metric>('value');
  const taken = kind !== 'dpr';
  const xs = COMPARE_X[kind];
  const refIdx = xs.indexOf(COMPARE_REF[kind]);
  // 撐幾回合：有效 HP ÷ 每回合承傷（不受傷 = 不畫）
  const conv = (v: number, ehp?: number) =>
    metric === 'rounds' && taken ? (v > 0 && ehp ? Math.round((ehp / v) * 10) / 10 : NaN) : v;

  const data = useMemo(
    () =>
      xs.map((x, i) => {
        const row: Record<string, number> = { x };
        if (current) row[CURRENT_KEY] = conv(current[i], currentEhp);
        for (const e of entries) row[e.id] = conv(e.dpr[i], e.ehp);
        return row;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entries, current, currentEhp, metric, kind],
  );

  if (entries.length === 0) return null;
  const valueName = !taken ? 'DPR' : metric === 'rounds' ? '撐幾回合' : '每回合承傷';
  const fmtV = (v: number | undefined) => (v === undefined || Number.isNaN(v) ? '∞' : v.toFixed(1));

  const nameOf = (key: string) => {
    if (key === CURRENT_KEY) return '目前設定';
    const e = entries.find((x) => x.id === key);
    return e ? [e.name, e.detail].filter(Boolean).join('・') : key;
  };

  const load = (code: string, name: string) => {
    const b = decodeBuild(code);
    if (!b) return;
    if (confirm(`載入「${name}」會取代目前的 Build，確定嗎？`)) useBuildStore.getState().load(b);
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-zinc-100">{TITLE[kind]}</span>
        <div className="flex gap-2 text-[11px]">
          {taken && (
            <button onClick={() => setMetric((m) => (m === 'value' ? 'rounds' : 'value'))} className="text-zinc-400 hover:text-zinc-200">
              {metric === 'value' ? '看回合數' : '看承傷'}
            </button>
          )}
          <button onClick={() => setShowTable((v) => !v)} className="text-zinc-400 hover:text-zinc-200">
            {showTable ? '隱藏數值表' : '數值表'}
          </button>
          <button
            onClick={() => confirm('清空這裡的所有比較？') && clear(kind)}
            className="text-zinc-500 hover:text-red-300"
          >
            清空
          </button>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 8, bottom: 0, left: -24 }}>
            <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
            <XAxis dataKey="x" stroke="#52525b" fontSize={10} tickLine={false} height={34}
              label={{ value: X_LABEL[kind], position: 'insideBottom', offset: 0, fill: '#52525b', fontSize: 10 }} />
            <YAxis stroke="#52525b" fontSize={10} tickLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#a1a1aa' }}
              itemStyle={{ color: '#e4e4e7' }}
              itemSorter={(item) => -(Number(item.value) || 0)}
              formatter={(v, key) => [fmtV(Number(v)), nameOf(String(key))]}
              labelFormatter={(l) => `${X_TEXT[kind](Number(l))}・${valueName}`}
            />
            {entries.map((e) => (
              <Line
                key={e.id}
                type="monotone"
                dataKey={e.id}
                stroke={COMPARE_COLORS[e.slot]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: '#18181b', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
            {current && (
              <Line
                type="monotone"
                dataKey={CURRENT_KEY}
                stroke={CURRENT_COLOR}
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={false}
                activeDot={{ r: 4, stroke: '#18181b', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 圖例（可改名、載回 Build、刪除） */}
      <ul className="mt-2 space-y-1.5">
        {entries.map((e, i) => (
          <li key={e.id} className="flex items-start gap-2 text-xs">
            <span className="mt-0.5 w-3 shrink-0 text-right text-[11px] text-zinc-500">{i + 1}</span>
            <span className="mt-1.5 h-0.5 w-4 shrink-0 rounded" style={{ backgroundColor: COMPARE_COLORS[e.slot] }} />
            <div className="min-w-0 flex-1">
              <input
                value={e.name}
                onChange={(ev) => rename(e.id, ev.target.value)}
                className="w-full rounded bg-transparent px-1 text-zinc-200 hover:bg-zinc-800 focus:bg-zinc-800 focus:outline-none"
              />
              <div className="px-1 text-[11px] text-zinc-500">
                {e.detail}・{X_TEXT[kind](xs[refIdx])}：<b className="text-zinc-300">{fmtV(conv(e.dpr[refIdx], e.ehp))}</b>
                {taken && e.ehp !== undefined && <>・有效 HP {e.ehp}</>}
              </div>
            </div>
            <button onClick={() => load(e.code, e.name)} className="shrink-0 text-zinc-400 hover:text-amber-300">
              載入
            </button>
            <button onClick={() => remove(e.id)} className="shrink-0 text-zinc-500 hover:text-red-300" aria-label="刪除">
              ✕
            </button>
          </li>
        ))}
        {current && (
          <li className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="w-3 shrink-0" />
            <span className="h-0 w-4 shrink-0 border-t-2 border-dashed" style={{ borderColor: CURRENT_COLOR }} />
            目前設定（{X_TEXT[kind](xs[refIdx])}：<b className="text-zinc-300">{fmtV(conv(current[refIdx], currentEhp))}</b>）
          </li>
        )}
      </ul>

      {showTable && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-right text-[11px] tabular-nums">
            <thead className="text-zinc-500">
              <tr>
                <th className="py-1 text-left font-normal">{taken ? X_LABEL[kind] : 'AC'}</th>
                {entries.map((e) => (
                  <th key={e.id} className="max-w-16 truncate px-1 font-normal" title={e.name}>
                    <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: COMPARE_COLORS[e.slot] }} />
                    {entries.indexOf(e) + 1}
                  </th>
                ))}
                {current && <th className="px-1 font-normal">目前</th>}
              </tr>
            </thead>
            <tbody className="text-zinc-300">
              {data.map((row) => (
                <tr key={row.x} className="border-t border-zinc-800">
                  <td className="py-0.5 text-left text-zinc-500">{row.x}</td>
                  {entries.map((e) => <td key={e.id} className="px-1">{fmtV(row[e.id])}</td>)}
                  {current && <td className="px-1">{fmtV(row[CURRENT_KEY])}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-[11px] leading-4 text-zinc-600">
        {NOTE[kind]}
      </p>
    </div>
  );
}
