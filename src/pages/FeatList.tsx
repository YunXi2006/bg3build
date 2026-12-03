import { useMemo, useState } from 'react';
import { FEATS } from '../data/feats';
import { ABILITY_NAMES } from '../types';

/** 模擬器會實際計算效果的專長（屬性 +1 之外的部分） */
const MODELED: Record<string, string> = {
  'ability-improvement': '屬性',
  actor: '技能專精',
  'great-weapon-master': 'DPR',
  sharpshooter: 'DPR',
  'savage-attacker': 'DPR',
  'tavern-brawler': 'DPR（徒手）',
  alert: '先攻',
  'spell-sniper': '戲法、致命一擊',
  tough: '生命值',
  skilled: '技能',
  'ritual-caster': '法術',
  'magic-initiate-bard': '法術',
  'magic-initiate-cleric': '法術',
  'magic-initiate-druid': '法術',
  'magic-initiate-sorcerer': '法術',
  'magic-initiate-warlock': '法術',
  'magic-initiate-wizard': '法術',
  'lightly-armoured': '護甲擅長',
  'moderately-armoured': '護甲擅長',
  'heavily-armoured': '護甲擅長',
  'medium-armour-master': 'AC',
  resilient: '豁免檢定',
};

type Filter = 'all' | 'half' | 'modeled';

export default function FeatList() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FEATS.filter((f) => {
      if (filter === 'half' && !f.halfAsi) return false;
      if (filter === 'modeled' && !MODELED[f.id] && !f.halfAsi) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.nameEn.toLowerCase().includes(q) && !f.desc.includes(q)) return false;
      return true;
    });
  }, [query, filter]);

  const chip = (active: boolean) =>
    `rounded-md px-3 py-1 text-sm transition-colors ${
      active ? 'bg-amber-500/20 text-amber-300' : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
    }`;

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-zinc-100">專長</h1>
      <p className="mb-6 text-sm text-zinc-500">
        BG3 在 4、8、12 級（戰士另有 6 級、遊蕩者另有 10 級）可選一個專長；除了「屬性提升」外，每個專長只能選一次。
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <button onClick={() => setFilter('all')} className={chip(filter === 'all')}>全部</button>
        <button onClick={() => setFilter('half')} className={chip(filter === 'half')}>半屬性專長（+1）</button>
        <button onClick={() => setFilter('modeled')} className={chip(filter === 'modeled')}>模擬器會計算</button>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋專長…"
          className="w-48 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
        />
        <span className="ml-auto text-sm text-zinc-500">{filtered.length} / {FEATS.length} 個專長</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((f) => (
          <div key={f.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-amber-200">{f.name}</span>
              <span className="shrink-0 text-xs text-zinc-500">{f.nameEn}</span>
            </div>
            <p className="mt-2 text-sm text-zinc-400">{f.desc}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {f.halfAsi && (
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
                  {f.halfAsi.length === 6 ? '任一屬性' : f.halfAsi.map((a) => ABILITY_NAMES[a]).join('或')} +1
                </span>
              )}
              {f.saveProficiency && (
                <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">該屬性豁免檢定擅長</span>
              )}
              {MODELED[f.id] && (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                  模擬器計入：{MODELED[f.id]}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <p className="py-10 text-center text-zinc-500">沒有符合條件的專長。</p>}
    </div>
  );
}
