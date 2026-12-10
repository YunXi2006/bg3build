import { useState } from 'react';
import type { DerivedCharacter } from '../engine/derive';
import type { CasterInfo } from '../engine/spellRules';
import {
  RACE_SOURCE,
  FEAT_SOURCE,
  type GrantedSpellGroup,
  type LandChoiceState,
  type SpellChoiceState,
} from '../engine/grants';
import type { OptionChoiceState } from '../engine/classOptions';
import { RACE_MAP } from '../data/races';
import { useBuildStore, type SpellPick } from '../store/build';
import { SPELLS, SPELL_MAP } from '../data/spells';
import { CLASS_MAP } from '../data/classes';
import { ABILITY_NAMES, type SpellDef } from '../types';

const EMPTY: SpellPick = { cantrips: [], spells: [] };

const levelLabel = (lv: number) => (lv === 0 ? '戲法' : `${lv} 環`);

const spellTitle = (s: SpellDef) =>
  `${s.desc}${s.damage ? `（${s.damage.dice} ${s.damage.type}）` : ''}`;

const byLevel = (ids: string[]) =>
  ids
    .map((id) => SPELL_MAP[id])
    .filter((s): s is SpellDef => !!s)
    .sort((a, b) => a.level - b.level);

export default function SpellPicker({ ch }: { ch: DerivedCharacter }) {
  const casterIds = new Set(ch.casters.map((c) => c.classId));
  // 沒有施法能力、但子職業有賦予法術或選項的職業（暗影武僧、魔射手…）
  const extraIds = [
    ...new Set([
      ...ch.grantedSpells.map((g) => g.classId),
      ...ch.spellChoices.map((c) => c.classId),
    ]),
  ].filter((id) => !casterIds.has(id) && id !== RACE_SOURCE && id !== FEAT_SOURCE);
  const featGroups = ch.grantedSpells.filter((g) => g.classId === FEAT_SOURCE);
  const featChoices = ch.spellChoices.filter((c) => c.classId === FEAT_SOURCE);
  const hasFeat = featGroups.length > 0 || featChoices.length > 0;
  const race = useBuildStore((s) => (s.raceId ? RACE_MAP[s.raceId] : undefined));
  const raceGroups = ch.grantedSpells.filter((g) => g.classId === RACE_SOURCE);
  const raceChoices = ch.spellChoices.filter((c) => c.classId === RACE_SOURCE);
  const hasRace = raceGroups.length > 0 || raceChoices.length > 0;

  if (ch.casters.length === 0 && extraIds.length === 0 && !hasRace && !hasFeat) return null;

  const forClass = (classId: string) => ({
    groups: ch.grantedSpells.filter((g) => g.classId === classId),
    choices: ch.spellChoices.filter((c) => c.classId === classId),
    lands: ch.landChoices.filter((l) => l.classId === classId),
    options: ch.optionChoices.filter((o) => o.classId === classId),
  });

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <h2 className="text-lg font-semibold text-zinc-100">6. 法術選擇</h2>
      <p className="mb-3 mt-0.5 text-xs text-zinc-600">點擊法術加入或移除，滑鼠移到法術上可看說明。</p>
      <div className="space-y-4">
        {hasRace && (
          <div className="rounded-lg border border-zinc-800/70 bg-zinc-900/50 p-3">
            <span className="font-semibold text-amber-200">種族：{race?.name}</span>
            <span className="ml-2 text-xs text-zinc-500">依角色總等級解鎖，不消耗法術位</span>
            <GrantBlocks groups={raceGroups} choices={raceChoices} lands={[]} options={[]} />
          </div>
        )}
        {hasFeat && (
          <div className="rounded-lg border border-zinc-800/70 bg-zinc-900/50 p-3">
            <span className="font-semibold text-amber-200">專長法術</span>
            <span className="ml-2 text-xs text-zinc-500">不佔職業名額</span>
            <GrantBlocks groups={featGroups} choices={featChoices} lands={[]} options={[]} />
          </div>
        )}
        {ch.casters.map((c) => (
          <CasterCard
            key={c.classId}
            caster={c}
            known={ch.knownSpells.find((k) => k.classId === c.classId) ?? EMPTY}
            {...forClass(c.classId)}
          />
        ))}
        {extraIds.map((classId) => {
          const entry = ch.classLevels.find((c) => c.classId === classId);
          return (
            <div key={classId} className="rounded-lg border border-zinc-800/70 bg-zinc-900/50 p-3">
              <span className="font-semibold text-amber-200">
                {CLASS_MAP[classId]?.name} {entry?.level}
              </span>
              <GrantBlocks {...forClass(classId)} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface GrantProps {
  groups: GrantedSpellGroup[];
  choices: SpellChoiceState[];
  lands: LandChoiceState[];
  options: OptionChoiceState[];
}

function CasterCard({
  caster, known, groups, choices, lands, options,
}: { caster: CasterInfo; known: SpellPick } & GrantProps) {
  const toggleSpell = useBuildStore((s) => s.toggleSpell);
  const levels = [
    ...(caster.cantrips > 0 ? [0] : []),
    ...Array.from({ length: caster.spells > 0 ? caster.maxSpellLevel : 0 }, (_, i) => i + 1),
  ];
  const [tab, setTab] = useState(levels[0] ?? 0);
  const [query, setQuery] = useState('');
  const activeTab = levels.includes(tab) ? tab : levels[0];

  const always = new Set(groups.filter((g) => g.kind === 'always').flatMap((g) => g.spellIds));
  const expanded = new Set(groups.filter((g) => g.kind === 'expanded').flatMap((g) => g.spellIds));

  const q = query.trim().toLowerCase();
  const list = SPELLS.filter(
    (s) =>
      (s.classes.includes(caster.listClassId) || expanded.has(s.id)) &&
      levels.includes(s.level) &&
      (q
        ? s.name.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)
        : s.level === activeTab),
  );

  // 法師：清單點擊＝學進／移出法術書；法術書點擊＝切換準備
  const isWizard = caster.spellbook !== undefined;
  const book = known.book ?? [];
  const scrollCount = isWizard ? Math.max(0, book.length - caster.spellbook!) : 0;
  const preparedFull = known.spells.length >= caster.spells;
  // 奧法騎士／詭術師：限定學派以外的法術數
  const rule = caster.schoolRule;
  const outside = (s: SpellDef) => !!rule && s.level > 0 && !rule.schools.includes(s.school);
  const otherCount = rule ? known.spells.filter((id) => outside(SPELL_MAP[id])).length : 0;

  const chosen = byLevel(isWizard ? known.cantrips : [...known.cantrips, ...known.spells]);
  const toggle = (s: SpellDef) =>
    toggleSpell(
      caster.classId,
      s.level === 0 ? 'cantrips' : isWizard ? 'book' : 'spells',
      s.id,
    );

  return (
    <div className="rounded-lg border border-zinc-800/70 bg-zinc-900/50 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-amber-200">
          {caster.className} {caster.level}
        </span>
        <span className="text-xs text-zinc-500">
          {caster.mode === 'known' ? '習得法術（升級時習得）' : '準備法術（長休後可更換）'}・
          {ABILITY_NAMES[caster.ability]}・最高 {caster.maxSpellLevel} 環
        </span>
      </div>

      <div className="mt-1.5 flex flex-wrap gap-3 text-sm">
        {caster.cantrips > 0 && <Counter label="戲法" n={known.cantrips.length} max={caster.cantrips} />}
        {isWizard && (
          <span className="text-zinc-400">
            法術書 {book.length}
            <span className="text-zinc-600">
              （升級可學 {caster.spellbook}
              {scrollCount > 0 && `，其中 ${scrollCount} 個視為抄寫卷軸`}）
            </span>
          </span>
        )}
        {caster.spells > 0 && (
          <Counter
            label={caster.mode === 'known' ? '法術' : '準備法術'}
            n={known.spells.length}
            max={caster.spells}
          />
        )}
        {rule && (
          <Counter label={`${rule.schools.join('、')}以外`} n={otherCount} max={rule.maxOther} />
        )}
      </div>
      {caster.note && <p className="mt-1 text-xs text-zinc-600">{caster.note}</p>}

      <GrantBlocks groups={groups} choices={choices} lands={lands} options={options} />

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

      {/* 法師法術書：點名稱切換準備，× 移出法術書 */}
      {isWizard && book.length > 0 && (
        <div className="mt-2">
          <div className="mb-1 text-[11px] text-zinc-500">法術書（點名稱切換是否準備）</div>
          <div className="flex flex-wrap gap-1.5">
            {byLevel(book).map((s) => {
              const prepared = known.spells.includes(s.id);
              const canPrepare = prepared || !preparedFull;
              return (
                <span
                  key={s.id}
                  className={`flex items-center rounded text-xs ${
                    prepared ? 'bg-amber-500/25 text-amber-200' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <button
                    onClick={() => toggleSpell(caster.classId, 'spells', s.id)}
                    disabled={!canPrepare}
                    title={`${s.desc}（${prepared ? '點擊取消準備' : canPrepare ? '點擊準備' : '準備數已滿'}）`}
                    className={`px-2 py-0.5 ${canPrepare ? '' : 'cursor-not-allowed opacity-60'}`}
                  >
                    <span className={prepared ? 'text-amber-400/60' : 'text-zinc-600'}>
                      {levelLabel(s.level)}
                    </span>{' '}
                    {s.name}
                    {prepared && <span className="ml-1 text-[10px]">已準備</span>}
                  </button>
                  <button
                    onClick={() => toggleSpell(caster.classId, 'book', s.id)}
                    title="移出法術書"
                    className="border-l border-zinc-700/60 px-1.5 py-0.5 hover:text-red-300"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* 環數分頁 + 搜尋 */}
      {levels.length > 0 && (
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
      )}

      {/* 法術清單 */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {list.map((s) => {
          if (always.has(s.id)) {
            return (
              <span
                key={s.id}
                title={`${spellTitle(s)}（子職業常備，不佔名額）`}
                className="cursor-help rounded-md border border-amber-500/30 px-2 py-1 text-xs text-amber-300/80"
              >
                {q && <span className="text-zinc-500">{levelLabel(s.level)} </span>}
                {s.name} <span className="text-[10px] text-amber-400/70">常備</span>
              </span>
            );
          }
          const isCantrip = s.level === 0;
          const inBook = !isCantrip && isWizard && book.includes(s.id);
          const on = isCantrip
            ? known.cantrips.includes(s.id)
            : isWizard
              ? inBook
              : known.spells.includes(s.id);
          // 法師法術書沒有上限（超過升級數量視為抄寫卷軸）
          const full = isCantrip
            ? known.cantrips.length >= caster.cantrips
            : isWizard
              ? false
              : known.spells.length >= caster.spells || (outside(s) && otherCount >= rule!.maxOther);
          const disabled = !on && full;
          const prepared = inBook && known.spells.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => toggle(s)}
              disabled={disabled}
              title={
                isWizard && !isCantrip
                  ? `${spellTitle(s)}（${inBook ? '點擊移出法術書' : '點擊學進法術書'}）`
                  : spellTitle(s)
              }
              className={`rounded-md px-2 py-1 text-xs transition-colors ${
                prepared
                  ? 'bg-amber-500/25 text-amber-200'
                  : on
                    ? isWizard
                      ? 'border border-amber-500/40 text-amber-200/80'
                      : 'bg-amber-500/25 text-amber-200'
                    : disabled
                      ? 'cursor-not-allowed bg-zinc-800/40 text-zinc-600'
                      : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {q && <span className="text-zinc-500">{levelLabel(s.level)} </span>}
              {s.name}
              {inBook && <span className="ml-1 text-[10px] text-amber-400/70">{prepared ? '已準備' : '書中'}</span>}
              {outside(s) && <span className="ml-1 text-[10px] text-sky-300/80">其他學派</span>}
              {expanded.has(s.id) && !s.classes.includes(caster.listClassId) && (
                <span className="ml-1 text-[10px] text-sky-300/80">宗主</span>
              )}
              {s.damage && s.damage.type !== '治療' && (
                <span className="ml-1 text-red-300/70">{s.damage.dice}</span>
              )}
              {s.concentration && <span className="ml-1 text-violet-300/70">專</span>}
            </button>
          );
        })}
        {levels.length > 0 && list.length === 0 && (
          <span className="text-xs text-zinc-600">沒有符合的法術。</span>
        )}
      </div>
    </div>
  );
}

/** 子職業賦予的常備法術、大地選擇與法術選擇 */
function GrantBlocks({ groups, choices, lands, options }: GrantProps) {
  const setChoice = useBuildStore((s) => s.setChoice);
  const alwaysGroups = groups.filter((g) => g.kind === 'always');
  const expandedGroups = groups.filter((g) => g.kind === 'expanded');
  if (groups.length === 0 && choices.length === 0 && lands.length === 0 && options.length === 0) return null;

  return (
    <div className="mt-2 space-y-2">
      {alwaysGroups.map((g) => {
        const spells = byLevel(g.spellIds);
        return (
          <div key={g.source} className="rounded-md bg-amber-500/5 px-2.5 py-2">
            <div className="text-xs text-amber-300/90">
              {g.classId === RACE_SOURCE
                ? `${g.source}・種族${g.spellIds.length > 0 && g.spellIds.every((id) => SPELL_MAP[id]?.tag) ? '能力（DC 以' : '法術（以'}${ABILITY_NAMES[g.ability]}${g.spellIds.length > 0 && g.spellIds.every((id) => SPELL_MAP[id]?.tag) ? '計算）' : '施放）'}`
                : g.classId === FEAT_SOURCE
                  ? `${g.source}・專長法術（以${ABILITY_NAMES[g.ability]}施放）`
                  : `${g.source}・常備法術（不佔名額，以${ABILITY_NAMES[g.ability]}施放）`}
            </div>
            {spells.length > 0 ? (
              <div className="mt-1 flex flex-wrap gap-1">
                {spells.map((s) => (
                  <span
                    key={s.id}
                    title={spellTitle(s)}
                    className="cursor-help rounded border border-amber-500/30 px-1.5 py-0.5 text-xs text-amber-200"
                  >
                    <span className="text-amber-400/60">
                      {s.kiCost ? `${s.kiCost} 氣` : s.tag ?? levelLabel(g.castLevels?.[s.id] ?? s.level)}
                    </span>{' '}
                    {s.name}
                  </span>
                ))}
              </div>
            ) : (
              <div className="mt-1 text-xs text-zinc-600">完成下方的選擇後會列在這裡。</div>
            )}
            {g.note && <div className="mt-1 text-[11px] text-zinc-500">{g.note}</div>}
          </div>
        );
      })}

      {expandedGroups.map((g) => (
        <div key={g.source} className="rounded-md bg-sky-500/5 px-2.5 py-2 text-xs text-sky-300/90">
          {g.source}・擴充法術表：{byLevel(g.spellIds).map((s) => s.name).join('、')}
          <span className="text-zinc-500">（可在下方清單中選擇，標示「宗主」）</span>
        </div>
      ))}

      {lands.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          {lands.map((l) => (
            <label key={l.key} className="flex items-center gap-1">
              {l.label}
              <select
                value={l.selected ?? ''}
                onChange={(e) => setChoice(l.key, e.target.value ? [e.target.value] : [])}
                className={`rounded-md border px-1.5 py-1 text-xs ${
                  l.selected
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                    : 'border-amber-500/50 bg-amber-500/10 text-amber-200'
                }`}
              >
                <option value="">選擇…</option>
                {l.options.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      {options.map((o) => (
        <OptionBlock key={o.key} choice={o} />
      ))}

      {choices.map((c) => (
        <ChoiceBlock key={c.key} choice={c} />
      ))}
    </div>
  );
}

/** 魔能祈喚／超魔：非法術的多選項目 */
export function OptionBlock({ choice }: { choice: OptionChoiceState }) {
  const setChoice = useBuildStore((s) => s.setChoice);
  const full = choice.selected.length >= choice.count;
  const toggle = (id: string) =>
    setChoice(
      choice.key,
      choice.selected.includes(id) ? choice.selected.filter((x) => x !== id) : [...choice.selected, id],
    );

  return (
    <div className="rounded-md border border-violet-500/20 px-2.5 py-2">
      <div className="text-xs text-zinc-300">
        {choice.label}・<Counter label="已選" n={choice.selected.length} max={choice.count} />
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {choice.options.map((o) => {
          const on = choice.selected.includes(o.id);
          const disabled = !on && full;
          return (
            <button
              key={o.id}
              onClick={() => toggle(o.id)}
              disabled={disabled}
              title={`${o.nameEn}：${o.desc}${'cost' in o ? `（${String(o.cost)}）` : ''}`}
              className={`rounded-md px-2 py-1 text-xs ${
                on
                  ? 'bg-violet-500/25 text-violet-200'
                  : disabled
                    ? 'cursor-not-allowed bg-zinc-800/40 text-zinc-600'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {o.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ChoiceBlock({ choice }: { choice: SpellChoiceState }) {
  const setChoice = useBuildStore((s) => s.setChoice);
  const [query, setQuery] = useState('');
  const big = choice.options.length > 40;
  const q = query.trim().toLowerCase();
  const options = byLevel(choice.options).filter(
    (s) =>
      choice.selected.includes(s.id) ||
      !big ||
      (q && (s.name.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q))),
  );
  const full = choice.selected.length >= choice.count;

  const toggle = (id: string) => {
    const next = choice.selected.includes(id)
      ? choice.selected.filter((x) => x !== id)
      : [...choice.selected, id];
    setChoice(choice.key, next);
  };

  return (
    <div className="rounded-md border border-zinc-800 px-2.5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-zinc-300">
          {choice.label}・<Counter label="已選" n={choice.selected.length} max={choice.count} />
        </span>
        {big && (
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋任何職業的法術…"
            className="w-44 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
          />
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {options.map((s) => {
          const on = choice.selected.includes(s.id);
          const disabled = !on && full;
          return (
            <button
              key={s.id}
              onClick={() => toggle(s.id)}
              disabled={disabled}
              title={spellTitle(s)}
              className={`rounded-md px-2 py-1 text-xs ${
                on
                  ? 'bg-amber-500/25 text-amber-200'
                  : disabled
                    ? 'cursor-not-allowed bg-zinc-800/40 text-zinc-600'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              <span className="text-zinc-500">{s.kiCost ? `${s.kiCost} 氣` : levelLabel(s.level)}</span> {s.name}
            </button>
          );
        })}
        {big && !q && choice.selected.length === 0 && (
          <span className="text-xs text-zinc-600">輸入關鍵字搜尋可選的法術。</span>
        )}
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
