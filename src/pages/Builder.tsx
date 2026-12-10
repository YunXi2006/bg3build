import { useEffect, useMemo, useState } from 'react';
import { useBuildStore, pointsSpent, POINT_BUY_TOTAL, type LevelChoice } from '../store/build';
import { encodeBuild, decodeBuild } from '../store/share';
import { deriveCharacter, featLevelsOf, type DerivedCharacter } from '../engine/derive';
import { FAVOURED_ENEMIES } from '../engine/skills';
import { PACT_BOONS, PACT_BOON_MAP, type PactBoonId } from '../data/pactBoons';
import { RACES, RACE_MAP } from '../data/races';
import { BACKGROUNDS } from '../data/backgrounds';
import { CLASSES, CLASS_MAP } from '../data/classes';
import { SKILL_MAP } from '../data/skills';
import { FEATS, FEAT_MAP } from '../data/feats';
import { ARMOURS, ARMOUR_MAP, ARMOUR_TYPE_NAME } from '../data/armour';
import { ITEMS, ITEM_MAP, MIRROR_OF_LOSS, RARITY_GROUPS, itemEffectText, type ItemDef, type ItemSlot } from '../data/items';
import { WEAPONS, WEAPON_MAP } from '../data/weapons';
import { resolveGear, type ItemField } from '../engine/gear';
import { ABILITY_NAMES, type AbilityKey } from '../types';
import CharacterPanel from '../components/CharacterPanel';
import DprPanel from '../components/DprPanel';
import DamageTakenPanel from '../components/DamageTakenPanel';
import SpellPicker, { OptionBlock } from '../components/SpellPicker';
import { PASSIVE_OPTIONS } from '../data/classPassives';

const ABILITY_ORDER: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export default function Builder() {
  const build = useBuildStore();
  const [copied, setCopied] = useState(false);

  // 從分享連結載入 Build，並把參數從網址移除
  useEffect(() => {
    const m = location.hash.match(/[?&]b=([^&]+)/);
    if (!m) return;
    const data = decodeBuild(m[1]);
    if (data) useBuildStore.getState().load(data);
    history.replaceState(null, '', `${location.pathname}${location.search}#/builder`);
  }, []);

  const ch = useMemo(
    () => deriveCharacter(build),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [build.raceId, build.subraceId, build.backgroundId, build.abilities, build.bonus2, build.bonus1, build.skillIds, build.levels, build.spellPicks, build.subclassChoices, build.equipment],
  );

  const share = async () => {
    const code = encodeBuild(build);
    const url = `${location.origin}${location.pathname}#/builder?b=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('複製此分享連結：', url);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-100">Build 模擬器</h1>
        <div className="flex gap-2">
          <button
            onClick={share}
            className="rounded-md bg-amber-500/20 px-3 py-1.5 text-sm text-amber-300 hover:bg-amber-500/30"
          >
            {copied ? '已複製連結 ✓' : '分享連結'}
          </button>
          <button
            onClick={() => {
              if (confirm('確定要清空目前的 Build 嗎？')) build.reset();
            }}
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-sm text-zinc-400 hover:border-red-500/50 hover:text-red-300"
          >
            重置
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <OriginSection />
          <AbilitySection />
          <LevelSection ch={ch} />
          <SkillSection ch={ch} />
          <EquipmentSection ch={ch} />
          <SpellPicker ch={ch} />
        </div>
        <div className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          <SimTabs ch={ch} build={build} />
          <CharacterPanel ch={ch} />
        </div>
      </div>
    </div>
  );
}

/* ---------- 模擬：傷害輸出／承受傷害（兩邊都保持掛載，切換不會遺失設定）---------- */
function SimTabs({ ch, build }: { ch: DerivedCharacter; build: ReturnType<typeof useBuildStore.getState> }) {
  const [tab, setTab] = useState<'dpr' | 'taken'>('dpr');
  return (
    <div>
      <div className="mb-2 flex rounded-lg bg-zinc-900/80 p-0.5 text-xs">
        {([['dpr', '傷害輸出'], ['taken', '承受傷害']] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-md py-1.5 ${
              tab === id ? (id === 'dpr' ? 'bg-amber-500/20 text-amber-200' : 'bg-rose-500/20 text-rose-200') : 'text-zinc-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={tab === 'dpr' ? 'space-y-4' : 'hidden'}>
        <DprPanel ch={ch} build={build} />
      </div>
      <div className={tab === 'taken' ? 'space-y-4' : 'hidden'}>
        <DamageTakenPanel ch={ch} build={build} />
      </div>
    </div>
  );
}

/* ---------- 出身：種族／背景 ---------- */
function OriginSection() {
  const { raceId, subraceId, backgroundId, setRace, setSubrace, setBackground } = useBuildStore();
  const race = raceId ? RACE_MAP[raceId] : undefined;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="mb-3 text-lg font-semibold text-zinc-100">1. 出身</h2>
      <div className="flex flex-wrap gap-3">
        <label className="text-sm text-zinc-400">
          種族
          <select
            value={raceId ?? ''}
            onChange={(e) => setRace(e.target.value || undefined, undefined)}
            className="ml-2 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
          >
            <option value="">選擇種族…</option>
            {RACES.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>
        {race && race.subraces.length > 0 && (
          <label className="text-sm text-zinc-400">
            亞種
            <select
              value={subraceId ?? ''}
              onChange={(e) => setSubrace(e.target.value || undefined)}
              className="ml-2 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
            >
              <option value="">選擇亞種…</option>
              {race.subraces.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        )}
        <label className="text-sm text-zinc-400">
          背景
          <select
            value={backgroundId ?? ''}
            onChange={(e) => setBackground(e.target.value || undefined)}
            className="ml-2 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-zinc-200"
          >
            <option value="">選擇背景…</option>
            {BACKGROUNDS.map((b) => (
              <option key={b.id} value={b.id}>{b.name}（{b.skills.map((s) => SKILL_MAP[s]?.name).join('、')}）</option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}

/* ---------- 屬性 Point Buy ---------- */
function AbilitySection() {
  const { abilities, setAbility, bonus2, bonus1, setBonus2, setBonus1 } = useBuildStore();
  const spent = pointsSpent(abilities);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">2. 屬性分配</h2>
        <span className={`text-sm ${spent === POINT_BUY_TOTAL ? 'text-emerald-400' : 'text-zinc-400'}`}>
          已用 {spent} / {POINT_BUY_TOTAL} 點
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {ABILITY_ORDER.map((k) => {
          const bonus = (bonus2 === k ? 2 : 0) + (bonus1 === k ? 1 : 0);
          return (
            <div key={k} className="rounded-lg bg-zinc-800/60 p-2 text-center">
              <div className="text-xs text-zinc-400">{ABILITY_NAMES[k]}</div>
              <div className="my-1 flex items-center justify-center gap-2">
                <button
                  onClick={() => setAbility(k, abilities[k] - 1)}
                  className="h-6 w-6 rounded bg-zinc-700 text-zinc-300 hover:bg-zinc-600"
                >
                  −
                </button>
                <span className="w-8 text-lg font-semibold text-zinc-100">
                  {abilities[k]}
                  {bonus > 0 && <span className="text-xs text-amber-400">+{bonus}</span>}
                </span>
                <button
                  onClick={() => setAbility(k, abilities[k] + 1)}
                  className="h-6 w-6 rounded bg-zinc-700 text-zinc-300 hover:bg-zinc-600"
                >
                  ＋
                </button>
              </div>
              <div className="flex justify-center gap-1">
                <button
                  onClick={() => setBonus2(bonus2 === k ? undefined : k)}
                  className={`rounded px-1.5 py-0.5 text-[11px] ${bonus2 === k ? 'bg-amber-500/30 text-amber-200' : 'bg-zinc-700/60 text-zinc-500 hover:text-zinc-300'}`}
                >
                  +2
                </button>
                <button
                  onClick={() => setBonus1(bonus1 === k ? undefined : k)}
                  className={`rounded px-1.5 py-0.5 text-[11px] ${bonus1 === k ? 'bg-amber-500/30 text-amber-200' : 'bg-zinc-700/60 text-zinc-500 hover:text-zinc-300'}`}
                >
                  +1
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-zinc-600">
        Point Buy 27 點（8~15，13 以上每點花費 2）；BG3 的種族 +2／+1 可自由指定任兩項屬性。
      </p>
    </section>
  );
}

/* ---------- 技能：首職業、種族、身兼多職、子職業、專長、專精 ---------- */
function SkillSection({ ch }: { ch: DerivedCharacter }) {
  const { levels, skillIds, toggleSkill, setChoice } = useBuildStore();
  const firstClass = levels[0] ? CLASS_MAP[levels[0].classId] : undefined;
  if (!firstClass && ch.skillChoices.length === 0) return null;

  const entry = (id: string) => ch.skills.find((s) => s.id === id);
  // 已由「其他來源」取得擅長：這一組的選項就不用再選
  const takenElsewhere = (id: string, key: string) => {
    const e = entry(id);
    return !!e && e.proficient && e.sources.some((s) => s.key !== key);
  };

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="text-lg font-semibold text-zinc-100">4. 技能</h2>
      <p className="mb-3 mt-0.5 text-xs text-zinc-600">
        灰色標示「已擅長」的技能已由其他來源取得；專精會讓該技能的擅長加值加倍。
      </p>
      <div className="space-y-3">
        {firstClass && (
          <SkillChips
            title={`${firstClass.name}職業技能`}
            count={firstClass.skillChoices.count}
            options={firstClass.skillChoices.from}
            selected={skillIds.filter((s) => firstClass.skillChoices.from.includes(s))}
            onToggle={(sid) => toggleSkill(sid, firstClass.skillChoices.count)}
            taken={(sid) => takenElsewhere(sid, 'class')}
          />
        )}
        {ch.skillChoices.map((c) => (
          <SkillChips
            key={c.key}
            title={c.label}
            count={c.count}
            options={c.options}
            selected={c.selected}
            expertise={c.kind !== 'proficiency'}
            onToggle={(sid) =>
              setChoice(
                c.key,
                c.selected.includes(sid) ? c.selected.filter((x) => x !== sid) : [...c.selected, sid],
              )
            }
            taken={(sid) =>
              c.kind === 'expertise' ? false : takenElsewhere(sid, c.key)
            }
          />
        ))}
        {ch.favouredEnemies.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
            {ch.favouredEnemies.map((fe) => (
              <label key={fe.key} className="flex items-center gap-1">
                宿敵（{fe.level} 級）
                <select
                  value={fe.selected ?? ''}
                  onChange={(e) => setChoice(fe.key, e.target.value ? [e.target.value] : [])}
                  className={`rounded-md border px-2 py-1 text-sm ${
                    fe.selected
                      ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                      : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <option value="">選擇宿敵…</option>
                  {FAVOURED_ENEMIES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}（{f.skill ? SKILL_MAP[f.skill]?.name : '無技能'}
                      {f.note ? `，${f.note}` : ''}）
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** 稀有度標籤（同名的一般護甲與稀有護甲靠這個分辨）：「稀有，」 */
function rarityName(i: ItemDef): string {
  const t = RARITY_GROUPS.find(([r]) => r && r === i.rarity)?.[1];
  return t ? `${t}，` : '';
}

/** 依遊戲稀有度分組（傳奇在最前），沒有物品的組別省略 */
function byRarity(items: ItemDef[]): [string, ItemDef[]][] {
  return RARITY_GROUPS.map(([r, title]) => [title, items.filter((i) => i.rarity === r)] as [string, ItemDef[]])
    .filter(([, list]) => list.length > 0);
}

/* ---------- 裝備：護甲／盾牌 ---------- */
function EquipmentSection({ ch }: { ch: DerivedCharacter }) {
  const { levels, equipment, setEquipment } = useBuildStore();
  if (levels.length === 0) return null;
  const eq = equipment ?? {};
  const profs = new Set(ch.armourProfs);
  const gear = resolveGear(eq);
  const genericArmour = !eq.body && eq.armourId ? ARMOUR_MAP[eq.armourId] : undefined;
  // 舊存檔：還沒在職業區選戰鬥風格時，保留裝備區的防禦風格勾選
  const styleChoices = ch.passiveChoices.filter((c) => c.key.includes(':style'));
  const hasStyle = ch.features.some((f) => f.name === '戰鬥風格') && !styleChoices.some((c) => c.selected.length > 0);
  const sel = 'rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-200';
  const bodyItems = ITEMS.filter((i) => i.slot === 'body');
  const main = eq.weapon ? ITEM_MAP[eq.weapon] : undefined;
  const mainBase = main?.weapon ? WEAPON_MAP[main.weapon.base] : undefined;

  const bodyValue = eq.body ? `item:${eq.body}` : eq.armourId ?? '';
  const setBody = (v: string) =>
    v.startsWith('item:')
      ? setEquipment({ body: v.slice(5), armourId: undefined })
      : setEquipment({ body: undefined, armourId: v || undefined });
  const offValue = eq.offhand ?? (eq.shield ? 'shield' : '');
  const setOff = (v: string) =>
    v === 'shield'
      ? setEquipment({ shield: true, offhand: undefined })
      : setEquipment({ shield: false, offhand: v || undefined });
  const bodyItem = eq.body ? ITEM_MAP[eq.body] : undefined;
  const offItem = eq.offhand ? ITEM_MAP[eq.offhand] : undefined;

  const slots: { field: ItemField; slot: ItemSlot; label: string }[] = [
    { field: 'weapon', slot: 'weapon', label: '主手' },
    { field: 'ranged', slot: 'ranged', label: '遠程武器' },
    { field: 'head', slot: 'head', label: '頭盔' },
    { field: 'cloak', slot: 'cloak', label: '披風' },
    { field: 'hands', slot: 'hands', label: '手套' },
    { field: 'feet', slot: 'feet', label: '靴子' },
    { field: 'neck', slot: 'neck', label: '護身符' },
    { field: 'ring1', slot: 'ring', label: '戒指 1' },
    { field: 'ring2', slot: 'ring', label: '戒指 2' },
    { field: 'elixir', slot: 'elixir', label: '靈藥' },
  ];
  const warnings: string[] = [];
  if (mainBase?.twoHanded && gear.shieldAc > 0) warnings.push(`${main!.name}是雙手武器，無法同時持盾。`);
  // 未擅長的武器：命中不加擅長加值、不能用武器動作
  const weaponProfs = new Set(ch.weaponProfs);
  for (const f of ['weapon', 'ranged'] as const) {
    const it = eq[f] ? ITEM_MAP[eq[f]!] : undefined;
    const b = it?.weapon ? WEAPON_MAP[it.weapon.base] : undefined;
    if (it && b && !weaponProfs.has(b.id)) warnings.push(`未擅長${b.name}（${it.name}）：攻擊擲骰不加擅長加值，也不能用武器動作。`);
  }
  // 遊戲判定未著甲才生效（沒有擅長組別的護甲如黯獄護甲、精靈鎖甲也算未著甲）
  const unarmouredItems = gear.items.filter((i) => i.unarmoured);
  if (unarmouredItems.length > 0 && !gear.unarmouredOk) {
    warnings.push(`${unarmouredItems.map((i) => i.name).join('、')}只在不著甲、不持盾時生效。`);
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="text-lg font-semibold text-zinc-100">5. 裝備</h2>
      <p className="mb-3 mt-0.5 text-xs text-zinc-600">
        護甲擅長：
        {(['light', 'medium', 'heavy', 'shield'] as const)
          .filter((p) => profs.has(p))
          .map((p) => (p === 'shield' ? '盾牌' : ARMOUR_TYPE_NAME[p]))
          .join('、') || '無'}
        。未擅長的護甲或盾牌會使攻擊、力量與敏捷檢定具劣勢，且無法施法。
      </p>
      <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400">
        <label className="flex items-center gap-2">
          護甲
          <select value={bodyValue} onChange={(e) => setBody(e.target.value)} className={sel}>
            <option value="">不著甲</option>
            {(['light', 'medium', 'heavy'] as const).map((t) => (
              <optgroup key={t} label={`${ARMOUR_TYPE_NAME[t]}${profs.has(t) ? '' : '（未擅長）'}`}>
                {ARMOURS.filter((a) => a.type === t).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}（AC {a.ac}
                    {t === 'light' ? ' + 敏捷' : t === 'medium' ? ' + 敏捷，上限 2' : ''}）
                  </option>
                ))}
                {bodyItems.filter((i) => i.armour?.type === t).map((i) => (
                  <option key={i.id} value={`item:${i.id}`}>
                    ★ {i.name}（{rarityName(i)}AC {i.armour!.ac}
                    {t === 'light' || i.armour!.fullDex ? ' + 敏捷' : t === 'medium' ? ' + 敏捷，上限 2' : ''}）
                  </option>
                ))}
              </optgroup>
            ))}
            <optgroup label="衣物（不算著甲）">
              {bodyItems.filter((i) => !i.armour).map((i) => (
                <option key={i.id} value={`item:${i.id}`}>★ {i.name}{i.rarity ? `（${rarityName(i).slice(0, -1)}）` : ''}</option>
              ))}
            </optgroup>
          </select>
        </label>
        {genericArmour && (
          <select
            value={eq.armourBonus ?? 0}
            onChange={(e) => setEquipment({ armourBonus: Number(e.target.value) })}
            className={sel}
          >
            {[0, 1, 2, 3].map((n) => <option key={n} value={n}>+{n} 護甲</option>)}
          </select>
        )}
        <label className="flex items-center gap-2">
          副手
          <select value={offValue} onChange={(e) => setOff(e.target.value)} className={sel}>
            <option value="">無</option>
            <option value="shield">盾牌（AC 2）</option>
            {byRarity(ITEMS.filter((i) => i.slot === 'offhand')).map(([title, list]) => (
              <optgroup key={title} label={title}>
                {list.map((i) => (
                  <option key={i.id} value={i.id}>★ {i.name}（AC {i.shieldAc}）</option>
                ))}
              </optgroup>
            ))}
          </select>
          {gear.shieldAc > 0 && !profs.has('shield') && <span className="text-red-400/80">未擅長</span>}
        </label>
        {eq.shield && !eq.offhand && (
          <select
            value={eq.shieldBonus ?? 0}
            onChange={(e) => setEquipment({ shieldBonus: Number(e.target.value) })}
            className={sel}
          >
            {[0, 1, 2].map((n) => <option key={n} value={n}>+{n} 盾牌</option>)}
          </select>
        )}
        {hasStyle && gear.armour && (
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={!!eq.defence}
              onChange={(e) => setEquipment({ defence: e.target.checked })}
              className="accent-amber-500"
            />
            防禦戰鬥風格（+1，舊設定；請改在職業區選戰鬥風格）
          </label>
        )}
        {!gear.armour && (
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={!!eq.mageArmour}
              onChange={(e) => setEquipment({ mageArmour: e.target.checked })}
              className="accent-amber-500"
            />
            魔法護甲（13 + 敏捷）
          </label>
        )}
      </div>
      {(bodyItem || offItem) && (
        <div className="mt-1.5 space-y-0.5 text-xs text-zinc-500">
          {[bodyItem, offItem].filter(Boolean).map((i) => (
            <div key={i!.id}>
              <span className="text-amber-300/80">{i!.name}</span>：{itemEffectText(i!)}
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-zinc-800/70 pt-3 sm:grid-cols-2 xl:grid-cols-3">
        {slots.map(({ field, slot, label }) => {
          const cur = eq[field] ? ITEM_MAP[eq[field]!] : undefined;
          const other = field === 'ring1' ? eq.ring2 : field === 'ring2' ? eq.ring1 : undefined;
          return (
            <div key={field} className="min-w-0">
              <select
                value={eq[field] ?? ''}
                onChange={(e) => setEquipment({ [field]: e.target.value || undefined })}
                className={`${sel} w-full`}
              >
                <option value="">{label}：無</option>
                {byRarity(ITEMS.filter((i) => i.slot === slot)).map(([title, list]) => (
                  <optgroup key={title} label={title}>
                    {list.map((i) => (
                      <option key={i.id} value={i.id} disabled={i.id === other}>
                        {label}：{i.name}
                        {i.weapon ? `（${WEAPON_MAP[i.weapon.base]?.name ?? ''}${i.weapon.bonus ? ` +${i.weapon.bonus}` : ''}）` : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {cur && (
                <div className="mt-0.5 line-clamp-3 text-[11px] leading-snug text-zinc-500" title={itemEffectText(cur)}>
                  {itemEffectText(cur)}
                </div>
              )}
            </div>
          );
        })}
        <div className="min-w-0">
          <select
            value={eq.mirror ?? ''}
            onChange={(e) => setEquipment({ mirror: (e.target.value || undefined) as AbilityKey | undefined })}
            className={`${sel} w-full`}
          >
            <option value="">{MIRROR_OF_LOSS.name}：未使用</option>
            {(Object.keys(ABILITY_NAMES) as AbilityKey[]).map((a) => (
              <option key={a} value={a}>
                {MIRROR_OF_LOSS.name}：{ABILITY_NAMES[a]} +{MIRROR_OF_LOSS.add}（上限 {MIRROR_OF_LOSS.max}）
              </option>
            ))}
          </select>
        </div>
      </div>
      {ch.itemNotes.length > 0 && (
        <p className="mt-1.5 text-xs text-zinc-500">{ch.itemNotes.join('；')}</p>
      )}
      {warnings.map((w) => (
        <p key={w} className="mt-1 text-xs text-red-400/80">{w}</p>
      ))}
      <p className="mt-2 text-sm text-zinc-300">
        AC <b className="text-amber-300">{ch.ac}</b>
        <span className="ml-2 text-xs text-zinc-500">{ch.acNote}</span>
        {gear.armour?.stealthDis &&
          !(gear.armour.type === 'medium' && ch.features.some((f) => f.name === '專長：中甲大師')) && (
            <span className="ml-2 text-xs text-zinc-500">・隱匿檢定劣勢</span>
          )}
      </p>
    </section>
  );
}

function SkillChips({
  title, count, options, selected, onToggle, taken, expertise,
}: {
  title: string;
  count: number;
  options: string[];
  selected: string[];
  onToggle: (sid: string) => void;
  taken: (sid: string) => boolean;
  expertise?: boolean;
}) {
  const full = selected.length >= count;
  const color = selected.length > count ? 'text-red-400' : full ? 'text-emerald-400' : 'text-amber-300';
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
        <span className="text-zinc-300">{title}</span>
        <span className={color}>
          已選 {selected.length} / {count}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.length === 0 && <span className="text-xs text-zinc-600">還沒有已擅長的技能可選。</span>}
        {options.map((sid) => {
          const active = selected.includes(sid);
          const isTaken = !active && taken(sid);
          const disabled = !active && (full || isTaken);
          return (
            <button
              key={sid}
              onClick={() => onToggle(sid)}
              disabled={disabled}
              className={`rounded-md px-2.5 py-1 text-sm transition-colors ${
                active
                  ? expertise
                    ? 'bg-amber-500/25 text-amber-200'
                    : 'bg-emerald-500/20 text-emerald-300'
                  : disabled
                    ? 'cursor-not-allowed bg-zinc-800/40 text-zinc-600'
                    : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {SKILL_MAP[sid]?.name ?? sid}
              {isTaken && <span className="ml-1 text-[10px]">已擅長</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 等級時間軸 ---------- */
function LevelSection({ ch }: { ch: DerivedCharacter }) {
  const { levels, addLevel, removeLastLevel } = useBuildStore();

  const existingClasses = [...new Set(levels.map((l) => l.classId))];

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="mb-3 text-lg font-semibold text-zinc-100">3. 等級升級（{levels.length} / 12）</h2>

      <div className="space-y-2">
        {levels.map((lv, i) => (
          <LevelRow key={i} index={i} choice={lv} />
        ))}
      </div>

      {ch.passiveChoices.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <div className="text-sm text-zinc-400">職業選擇（戰鬥風格、自然探索者、戰技等；滑鼠移到選項上可看說明）</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {ch.passiveChoices.map((c) => <OptionBlock key={c.key} choice={c} />)}
          </div>
        </div>
      )}

      {levels.length > 0 && (
        <button
          onClick={removeLastLevel}
          className="mt-2 rounded-md border border-zinc-700 px-2.5 py-1 text-xs text-zinc-500 hover:border-red-500/50 hover:text-red-300"
        >
          移除最後一級
        </button>
      )}

      {levels.length < 12 && (
        <div className="mt-4">
          <div className="mb-2 text-sm text-zinc-400">
            {levels.length === 0 ? '選擇你的起始職業：' : `第 ${levels.length + 1} 級要升哪個職業？`}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CLASSES.map((c) => {
              // BG3 兼職沒有屬性門檻（不同於 D&D 5e 的主屬性 13），任何職業都能升
              return (
                <button
                  key={c.id}
                  onClick={() => addLevel(c.id)}
                  className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:bg-amber-500/20 hover:text-amber-300"
                >
                  {c.name}
                  {existingClasses.includes(c.id) && (
                    <span className="ml-1 text-xs text-zinc-500">
                      {levels.filter((l) => l.classId === c.id).length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function LevelRow({ index, choice }: { index: number; choice: LevelChoice }) {
  const { levels, updateLevel } = useBuildStore();
  const cls = CLASS_MAP[choice.classId];
  if (!cls) return null;

  // 此列的「職業等級」
  const classLevel = levels.slice(0, index + 1).filter((l) => l.classId === choice.classId).length;
  const needsSubclass = classLevel === cls.subclassLevel;
  const needsFeat = featLevelsOf(choice.classId).includes(classLevel);
  const needsPact = choice.classId === 'warlock' && classLevel === 3;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800/70 bg-zinc-900/50 px-3 py-2">
      <span className="w-14 text-sm font-semibold text-amber-300">Lv {index + 1}</span>
      <span className="rounded bg-zinc-800 px-2 py-0.5 text-sm text-zinc-200">
        {cls.name} {classLevel}
      </span>

      {needsPact && (
        <select
          value={choice.pactBoon ?? ''}
          onChange={(e) =>
            updateLevel(index, { pactBoon: (e.target.value || undefined) as PactBoonId | undefined })
          }
          title={choice.pactBoon ? PACT_BOON_MAP[choice.pactBoon].desc : '選擇魔契恩澤'}
          className={`rounded-md border px-2 py-1 text-sm ${choice.pactBoon ? 'border-zinc-700 bg-zinc-900 text-zinc-200' : 'border-amber-500/50 bg-amber-500/10 text-amber-200'}`}
        >
          <option value="">選擇魔契恩澤…</option>
          {PACT_BOONS.map((p) => (
            <option key={p.id} value={p.id} title={p.desc}>{p.name}</option>
          ))}
        </select>
      )}

      {needsSubclass && (
        <select
          value={choice.subclassId ?? ''}
          onChange={(e) => updateLevel(index, { subclassId: e.target.value || undefined })}
          className={`rounded-md border px-2 py-1 text-sm ${choice.subclassId ? 'border-zinc-700 bg-zinc-900 text-zinc-200' : 'border-amber-500/50 bg-amber-500/10 text-amber-200'}`}
        >
          <option value="">選擇{cls.subclassTitle}…</option>
          {cls.subclasses.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      )}

      {needsFeat && (
        <>
          <select
            value={choice.featId ?? ''}
            onChange={(e) =>
              updateLevel(index, { featId: e.target.value || undefined, asi: undefined, featAbility: undefined, featElement: undefined, featWeapons: undefined, featManoeuvres: undefined })
            }
            className={`max-w-56 rounded-md border px-2 py-1 text-sm ${choice.featId ? 'border-zinc-700 bg-zinc-900 text-zinc-200' : 'border-amber-500/50 bg-amber-500/10 text-amber-200'}`}
            title={choice.featId ? FEAT_MAP[choice.featId]?.desc : '選擇專長'}
          >
            <option value="">選擇專長…</option>
            {FEATS.map((f) => (
              <option key={f.id} value={f.id} title={f.desc}>{f.name}</option>
            ))}
          </select>
          {choice.featId === 'ability-improvement' && (
            <AsiPicker index={index} choice={choice} />
          )}
          {choice.featId === 'weapon-master' &&
            [0, 1, 2, 3].map((k) => {
              const cur = choice.featWeapons ?? [];
              return (
                <select
                  key={k}
                  value={cur[k] ?? ''}
                  onChange={(e) => {
                    const next = [...cur];
                    next[k] = e.target.value;
                    updateLevel(index, { featWeapons: next.filter(Boolean) });
                  }}
                  className={`rounded-md border px-2 py-1 text-sm ${
                    cur[k]
                      ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                      : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <option value="">武器 {k + 1}…</option>
                  {WEAPONS.filter((w) => w.id !== 'unarmed' && (w.id === cur[k] || !cur.includes(w.id))).map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              );
            })}
          {choice.featId === 'martial-adept' &&
            [0, 1].map((k) => {
              const cur = choice.featManoeuvres ?? [];
              return (
                <select
                  key={k}
                  value={cur[k] ?? ''}
                  onChange={(e) => {
                    const next = [...cur];
                    next[k] = e.target.value;
                    updateLevel(index, { featManoeuvres: next.filter(Boolean) });
                  }}
                  title={PASSIVE_OPTIONS.man.find((o) => o.id === cur[k])?.desc}
                  className={`rounded-md border px-2 py-1 text-sm ${
                    cur[k]
                      ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                      : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <option value="">戰技 {k + 1}…</option>
                  {PASSIVE_OPTIONS.man.filter((o) => o.id === cur[k] || !cur.includes(o.id)).map((o) => (
                    <option key={o.id} value={o.id} title={o.desc}>{o.name}</option>
                  ))}
                </select>
              );
            })}
          {choice.featId === 'elemental-adept' && (
            <select
              value={choice.featElement ?? ''}
              onChange={(e) => updateLevel(index, { featElement: e.target.value || undefined })}
              className={`rounded-md border px-2 py-1 text-sm ${
                choice.featElement
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                  : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
              }`}
            >
              <option value="">選擇元素…</option>
              {['強酸', '寒冷', '火焰', '閃電', '雷鳴'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
          {(() => {
            const opts = choice.featId ? FEAT_MAP[choice.featId]?.halfAsi : undefined;
            if (!opts) return null;
            if (opts.length === 1) {
              return <span className="text-xs text-zinc-500">{ABILITY_NAMES[opts[0]]} +1</span>;
            }
            return (
              <select
                value={choice.featAbility ?? ''}
                onChange={(e) =>
                  updateLevel(index, { featAbility: (e.target.value || undefined) as AbilityKey | undefined })
                }
                className={`rounded-md border px-2 py-1 text-sm ${
                  choice.featAbility
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                    : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
                }`}
              >
                <option value="">選擇 +1 屬性…</option>
                {opts.map((k) => (
                  <option key={k} value={k}>
                    {ABILITY_NAMES[k]} +1{FEAT_MAP[choice.featId!]?.saveProficiency ? '（含豁免檢定擅長）' : ''}
                  </option>
                ))}
              </select>
            );
          })()}
        </>
      )}
    </div>
  );
}

function AsiPicker({ index, choice }: { index: number; choice: LevelChoice }) {
  const { updateLevel } = useBuildStore();
  const [a, b] = choice.asi ?? [undefined, undefined];

  const setAsi = (pos: 0 | 1, key: AbilityKey) => {
    const next: [AbilityKey, AbilityKey] = [a ?? 'STR', b ?? 'STR'];
    next[pos] = key;
    updateLevel(index, { asi: next });
  };

  return (
    <span className="flex items-center gap-1 text-sm text-zinc-400">
      {([0, 1] as const).map((pos) => (
        <select
          key={pos}
          value={(pos === 0 ? a : b) ?? ''}
          onChange={(e) => setAsi(pos, e.target.value as AbilityKey)}
          className="rounded-md border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-sm text-zinc-200"
        >
          <option value="">+1…</option>
          {ABILITY_ORDER.map((k) => (
            <option key={k} value={k}>{ABILITY_NAMES[k]}</option>
          ))}
        </select>
      ))}
    </span>
  );
}
