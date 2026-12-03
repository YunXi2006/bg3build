import { useMemo, useState } from 'react';
import { WEAPONS, WEAPON_CATEGORY_NAME, weaponTags, type WeaponDef } from '../data/weapons';
import { CLASSES } from '../data/classes';

type Kind = 'all' | 'melee' | 'ranged';

const GROUPS: { title: string; match: (w: WeaponDef) => boolean }[] = [
  { title: '簡易近戰武器', match: (w) => w.category === 'simple' && !w.ranged },
  { title: '軍用近戰武器', match: (w) => w.category === 'martial' && !w.ranged },
  { title: '簡易遠程武器', match: (w) => w.category === 'simple' && !!w.ranged },
  { title: '軍用遠程武器', match: (w) => w.category === 'martial' && !!w.ranged },
];

/** 首職業 1 級就擅長這把武器的職業（依類別或個別武器） */
function proficientClasses(w: WeaponDef): string[] {
  if (!w.category) return [];
  const cat = WEAPON_CATEGORY_NAME[w.category];
  return CLASSES.filter((c) => c.weapons.includes(cat) || c.weapons.includes(w.name)).map((c) => c.name);
}

const ABILITY_LABEL = { STR: '力量', DEX: '敏捷', finesse: '力量或敏捷' } as const;

export default function WeaponList() {
  const [kind, setKind] = useState<Kind>('all');
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WEAPONS.filter((w) => {
      if (!w.category) return false;
      if (kind === 'melee' && w.ranged) return false;
      if (kind === 'ranged' && !w.ranged) return false;
      if (q && !w.name.toLowerCase().includes(q) && !w.nameEn.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [kind, query]);

  const chip = (active: boolean) =>
    `rounded-md px-3 py-1 text-sm transition-colors ${
      active ? 'bg-amber-500/20 text-amber-300' : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
    }`;

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-zinc-100">武器</h1>
      <p className="mb-6 text-sm text-zinc-500">
        基礎武器數值取自遊戲資料；實際裝備另有 +1～+3 等魔法加值與特效。靈巧武器取力量或敏捷較高者計算命中與傷害。
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <button onClick={() => setKind('all')} className={chip(kind === 'all')}>全部</button>
        <button onClick={() => setKind('melee')} className={chip(kind === 'melee')}>近戰</button>
        <button onClick={() => setKind('ranged')} className={chip(kind === 'ranged')}>遠程</button>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋武器…"
          className="w-48 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
        />
        <span className="ml-auto text-sm text-zinc-500">{list.length} 種武器</span>
      </div>

      <div className="space-y-8">
        {GROUPS.map((g) => {
          const items = list.filter(g.match);
          if (items.length === 0) return null;
          return (
            <section key={g.title}>
              <h2 className="mb-3 text-lg font-semibold text-zinc-100">{g.title}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((w) => {
                  const profs = proficientClasses(w);
                  return (
                    <div key={w.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-amber-200">{w.name}</span>
                        <span className="shrink-0 text-xs text-zinc-500">{w.nameEn}</span>
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-xl font-bold text-zinc-100">{w.dice}</span>
                        <span className="text-sm text-zinc-400">{w.damageType}</span>
                        <span className="ml-auto text-xs text-zinc-500">{ABILITY_LABEL[w.ability]}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        {weaponTags(w).map((t) => (
                          <span key={t} className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">{t}</span>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] leading-4 text-zinc-500">
                        擅長職業：{profs.length > 0 ? profs.join('、') : '無（需種族或專長）'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      {list.length === 0 && <p className="py-10 text-center text-zinc-500">沒有符合條件的武器。</p>}
    </div>
  );
}
