import { useMemo, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Legend,
} from 'recharts';
import type { DerivedCharacter } from '../engine/derive';
import { ABILITY_NAMES, type AbilityKey } from '../types';
import { DAMAGE_TYPES, PHYSICAL, type DamageType, type ResistanceEntry } from '../engine/defence';
import {
  attackTaken, saveTaken, type DamageSource, type DefenderState, type ReactionId, type TakenResult,
} from '../engine/damageTaken';
import { parseDice } from '../engine/dice';
import { resolveGear } from '../engine/gear';
import type { AdvState } from '../engine/dpr';
import { wildShapeInfo, availableForms, formStats } from '../engine/wildShape';
import type { BuildState } from '../store/build';
import { encodeBuild } from '../store/share';
import { useCompareStore, COMPARE_X, MAX_COMPARE, compareName } from '../store/compare';
import ComparePanel from './ComparePanel';

const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const round1 = (n: number) => Math.round(n * 10) / 10;
const ABILITIES: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const SOURCE_NAMES: Record<DamageSource, string> = { weapon: '非魔法武器', magic: '魔法武器', spell: '法術' };
const REACTION_NAMES: Record<ReactionId, string> = {
  none: '不使用反應',
  shield: '護盾術（AC +5）',
  uncanny: '直覺閃避（傷害減半一次）',
  deflect: '撥擋飛彈',
  duellist: '防禦式決鬥',
  flare: '守禦閃光（一次攻擊劣勢）',
  block: '盾牌大師：格擋',
};
const ATK_RANGE = COMPARE_X['taken-attack']; // 敵人命中 +2 ~ +15
const DC_RANGE = COMPARE_X['taken-save']; // DC 10 ~ 22

type Mode = 'attack' | 'save';

const sel = 'rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200';
const num = 'w-14 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-zinc-200';

export default function DamageTakenPanel({ ch, build }: { ch: DerivedCharacter; build: BuildState }) {
  const elixirId = build.equipment?.elixir;
  const d = ch.defence;
  const c = d.combat;
  const [mode, setMode] = useState<Mode>('attack');
  // 敵人：武器／法術攻擊
  const [atkBonus, setAtkBonus] = useState(7);
  const [attacks, setAttacks] = useState(2);
  const [atkDice, setAtkDice] = useState('1d10+4');
  const [atkType, setAtkType] = useState<DamageType>('揮砍');
  const [source, setSource] = useState<DamageSource>('weapon');
  const [ranged, setRanged] = useState(false);
  const [enemyAdv, setEnemyAdv] = useState<AdvState>('normal');
  // 敵人：豁免型法術
  const [dc, setDc] = useState(15);
  const [saveAbility, setSaveAbility] = useState<AbilityKey>('DEX');
  const [saveCount, setSaveCount] = useState(1);
  const [saveDice, setSaveDice] = useState('8d6');
  const [saveType, setSaveType] = useState<DamageType>('火焰');
  const [half, setHalf] = useState(true);
  // 角色的防禦選項
  const [reaction, setReaction] = useState<ReactionId>('none');
  const [rage, setRage] = useState(false);
  const [bear, setBear] = useState(false);
  const [dodge, setDodge] = useState(false);
  const [blur, setBlur] = useState(false);
  const [haste, setHaste] = useState(false);
  const [dualWield, setDualWield] = useState(false);
  const hasShieldEq = useMemo(() => resolveGear(build.equipment ?? {}).shieldAc > 0, [build.equipment]);
  const [faith, setFaith] = useState(false);
  const [bladesong, setBladesong] = useState(false);
  const [extraAc, setExtraAc] = useState(0);
  const [condOn, setCondOn] = useState<Record<string, boolean>>({});
  const [tempHp, setTempHp] = useState(0);
  // 裝備的條件效果
  const [displace, setDisplace] = useState(true);
  const [arcanic, setArcanic] = useState(false);
  // 荒野形態：以形態承受傷害（'' = 角色本體）
  const [wildId, setWildId] = useState('');
  const wildInfo = useMemo(() => wildShapeInfo(ch), [ch]);
  const wildForms = useMemo(() => (wildInfo ? availableForms(wildInfo) : []), [wildInfo]);
  const wildForm = wildForms.find((f) => f.id === wildId);
  const wildStats = wildForm && wildInfo ? formStats(wildForm, wildInfo, elixirId) : undefined;

  // 可以開關的條件抗性（狂暴另外處理）
  const condResists = useMemo(
    () => d.resistances.filter((r) => r.cond && r.cond !== 'rage'),
    [d.resistances],
  );
  const knowsShield = !!ch.spellStats['shield'];
  const reactions = useMemo(() => {
    const list: ReactionId[] = ['none', 'shield'];
    if (c.uncannyDodge) list.push('uncanny');
    if (c.deflectAvg !== undefined) list.push('deflect');
    if (c.defensiveDuellist) list.push('duellist');
    if (c.wardingFlare) list.push('flare');
    if (c.shieldBlock) list.push('block');
    return list;
  }, [c]);
  const formReactions: ReactionId[] = ['none', 'uncanny', 'deflect'];
  const effReaction =
    reactions.includes(reaction) && (!wildForm || formReactions.includes(reaction)) ? reaction : 'none';

  const diceOk = (s: string) => parseDice(s).length > 0;
  const incomingType = mode === 'attack' ? atkType : saveType;

  /** 依目前選項組出角色狀態；bare = 不使用任何防禦選項（只留常駐效果） */
  const defender = (bare: boolean): DefenderState => {
    const resist = { ...d.resistMap };
    const add = (types: DamageType[]) => {
      for (const t of types) if (resist[t] !== 'immune') resist[t] = 'resist';
    };
    let spellResist = false;
    if (!bare) {
      if (rage && c.rage) add(c.bearHeart || (bear && c.wildheart) ? DAMAGE_TYPES.filter((t) => t !== '心靈') : PHYSICAL);
    }
    // 形態自帶抗性（元素執政官：非魔法物理抗性、元素抗性與免疫）常駐
    if (wildForm) {
      for (const r of wildForm.resist ?? []) if (!r.nonMagical || source === 'weapon') add(r.types);
      for (const t of wildForm.immune ?? []) resist[t] = 'immune';
    }
    if (!bare) {
      condResists.forEach((r, i) => {
        if (!condOn[i]) return;
        if (r.source === '防衛靈光') spellResist = true;
        else if (r.types.length === 0) add([incomingType]); // 魔族體魄：選敵人的傷害類型
        else add(r.types);
      });
    }
    // 形態中裝備不生效：極效防禦長袍、移位斗篷、物品減傷都不算
    const arcanicOn = !wildStats && !bare && arcanic && c.arcanicDefence !== undefined;
    // 雙持客：雙持時 AC +1（持盾就不是雙持）
    const dualOn = !wildStats && dualWield && c.dualWielder && !hasShieldEq;
    const ac =
      (wildStats ? wildStats.ac : ch.ac) +
      (bare ? 0 : (haste ? 2 : 0) + (faith ? 2 : 0) + (!wildStats && bladesong && c.bladesongAc ? c.bladesongAc : 0) + extraAc) +
      (dualOn && !bare ? 1 : 0) +
      (arcanicOn ? 1 : 0);
    // 豁免型法術一律視為「對抗法術」：加上黯獄頭盔等的法術豁免加值
    // 形態的力量、敏捷、體質豁免 = 形態調整值 + 角色的豁免擅長
    const formSave = (ab: AbilityKey) =>
      wildStats && (ab === 'STR' || ab === 'DEX' || ab === 'CON') ? wildStats.mods[ab] : undefined;
    const saveBonus = Object.fromEntries(
      d.saves.map((s) => {
        const f = formSave(s.ability);
        if (f !== undefined) return [s.ability, f + (s.proficient ? ch.profBonus : 0)];
        return [s.ability, s.bonus + s.spellBonus + (arcanicOn ? c.arcanicDefence! : 0)];
      }),
    ) as Record<AbilityKey, number>;
    const saveAdv = Object.fromEntries(
      d.saves.map((s) => [
        s.ability,
        s.advantage.length > 0 ||
          s.condAdvantage.some((a) => a.cond === 'spell') ||
          (!bare && rage && s.condAdvantage.some((a) => a.cond === 'rage')) ||
          (!bare && dodge && s.ability === 'DEX'),
      ]),
    ) as Record<AbilityKey, boolean>;
    return {
      ac,
      saveBonus,
      saveAdv,
      resist,
      spellResist,
      saveDis: Object.fromEntries(d.saves.map((s) => [s.ability, s.disadvantage.length > 0])) as Record<AbilityKey, boolean>,
      saveDie: d.saves[0]?.die ?? 0,
      luck: build.raceId === 'halfling',
      flatReduction: wildStats ? 0 : c.flatReduction,
      allReduction: wildStats ? 0 : c.itemReduction,
      weaponResist: wildStats ? false : c.weaponResist,
      critImmune: wildStats ? false : c.critImmune,
      displacement: !wildStats && !bare && displace && c.displacement,
      multiattackDefence: !wildStats && c.multiattackDefence,
      evasion: c.evasion,
      reaction: bare ? 'none' : effReaction,
      deflectAvg: c.deflectAvg ?? 0,
      duellistBonus: ch.profBonus,
    };
  };

  const imposeDis = dodge || blur;
  const advFor = (bare: boolean): AdvState => {
    // 維康妮亞的行走堡壘：對你的法術攻擊具劣勢（常駐）
    const dis = (!bare && imposeDis) || (source === 'spell' && c.spellAttackDis);
    if (!dis) return enemyAdv;
    return enemyAdv === 'adv' ? 'normal' : 'dis';
  };

  const run = (bare: boolean, x?: number): TakenResult | null => {
    if (mode === 'attack') {
      if (!diceOk(atkDice)) return null;
      return attackTaken(
        { attackBonus: x ?? atkBonus, attacks, dice: atkDice, type: atkType, source, ranged, adv: advFor(bare) },
        defender(bare),
      );
    }
    if (!diceOk(saveDice)) return null;
    return saveTaken({ dc: x ?? dc, ability: saveAbility, count: saveCount, dice: saveDice, type: saveType, half }, defender(bare));
  };

  const result = run(false);
  const bareResult = run(true);
  const hasOptions = !!result && !!bareResult && Math.abs(result.dmg - bareResult.dmg) > 0.05;
  const range = mode === 'attack' ? ATK_RANGE : DC_RANGE;
  const chartData = result
    ? range.map((x) => ({ x, dmg: round1(run(false, x)!.dmg), bare: round1(run(true, x)!.dmg) }))
    : [];
  const xLabel = mode === 'attack' ? '敵人命中加值' : '法術豁免 DC';
  // 形態生命值歸零時變回原形，超出的傷害由本體承受
  const ehp = (wildStats?.hp ?? 0) + ch.hp + tempHp;
  const rounds = result && result.dmg > 0 ? ehp / result.dmg : Infinity;

  // 比較：每回合承傷曲線（橫軸同上方的圖）與有效 HP
  const cmpKind = mode === 'attack' ? 'taken-attack' : 'taken-save';
  const curve = result ? range.map((x) => round1(run(false, x)!.dmg)) : null;
  const compareCount = useCompareStore((s) => s.entries.filter((e) => e.kind === cmpKind).length);
  const addCompare = useCompareStore((s) => s.add);
  const compareDetail = () => {
    const parts: string[] = [];
    if (mode === 'attack') {
      parts.push(`${SOURCE_NAMES[source]} ${atkDice} ${atkType} ×${attacks}`);
      if (ranged) parts.push('遠程');
      if (enemyAdv !== 'normal') parts.push(enemyAdv === 'adv' ? '敵人優勢' : '敵人劣勢');
    } else {
      parts.push(`${ABILITY_NAMES[saveAbility]}豁免 ${saveDice} ${saveType} ×${saveCount}${half ? '' : '・不減半'}`);
    }
    if (wildForm) parts.push(`荒野形態：${wildForm.name}`);
    if (effReaction !== 'none') parts.push(REACTION_NAMES[effReaction]);
    if (rage && c.rage) parts.push(c.bearHeart || (bear && c.wildheart) ? '狂暴（蠻熊之心）' : '狂暴');
    if (haste) parts.push('加速');
    if (dualWield && c.dualWielder) parts.push('雙持');
    if (faith) parts.push('虔誠護盾');
    if (blur) parts.push('朦朧術');
    if (dodge) parts.push('閃避');
    if (extraAc) parts.push(`AC +${extraAc}`);
    if (tempHp) parts.push(`臨時生命值 ${tempHp}`);
    return parts.join('・');
  };
  const saveCompare = () => {
    if (!curve) return;
    addCompare({ kind: cmpKind, name: compareName(ch, build), detail: compareDetail(), dpr: curve, ehp, code: encodeBuild(build) });
  };
  const tempHints = d.traits.filter((t) => t.kind === 'temphp' || t.name === '奧術守禦');
  const deathSaves = d.traits.filter((t) => t.kind === 'death');

  if (ch.totalLevel === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="text-sm font-semibold text-zinc-100">承傷期望</div>
        <p className="mt-2 text-sm text-zinc-600">先選擇職業與等級，這裡會計算每回合承受的期望傷害。</p>
      </div>
    );
  }

  return (
    <>
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-zinc-100">承傷期望</span>
        <div className="flex rounded-md bg-zinc-800 p-0.5">
          {(['attack', 'save'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded px-2.5 py-1 text-xs ${mode === m ? 'bg-rose-500/25 text-rose-200' : 'text-zinc-400'}`}
            >
              {m === 'attack' ? '攻擊擲骰' : '豁免型法術'}
            </button>
          ))}
        </div>
      </div>

      {/* 敵人 */}
      <div className="space-y-2 rounded-md bg-rose-500/5 px-2 py-2 text-xs">
        <div className="text-rose-300/90">敵人</div>
        {mode === 'attack' ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-zinc-400">
              <label className="flex items-center gap-1">
                命中 +
                <input type="number" min={0} max={20} value={atkBonus} onChange={(e) => setAtkBonus(Number(e.target.value))} className={num} />
              </label>
              <label className="flex items-center gap-1">
                每回合
                <input type="number" min={1} max={8} value={attacks} onChange={(e) => setAttacks(Number(e.target.value))} className={num} />
                次
              </label>
              <label className="flex items-center gap-1">
                每擊
                <input value={atkDice} onChange={(e) => setAtkDice(e.target.value)} className={`w-20 ${num} ${diceOk(atkDice) ? '' : 'border-red-500'}`} />
              </label>
              <select value={atkType} onChange={(e) => setAtkType(e.target.value as DamageType)} className={sel}>
                {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-zinc-400">
              <select value={source} onChange={(e) => setSource(e.target.value as DamageSource)} className={sel}>
                {(Object.keys(SOURCE_NAMES) as DamageSource[]).map((s) => <option key={s} value={s}>{SOURCE_NAMES[s]}</option>)}
              </select>
              <Toggle checked={ranged} onChange={setRanged} label="遠程攻擊" />
              <div className="flex rounded-md bg-zinc-800 p-0.5">
                {([['dis', '劣勢'], ['normal', '普通'], ['adv', '優勢']] as [AdvState, string][]).map(([v, label]) => (
                  <button
                    key={v}
                    onClick={() => setEnemyAdv(v)}
                    className={`rounded px-2 py-1 ${enemyAdv === v ? 'bg-sky-500/25 text-sky-200' : 'text-zinc-400'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-zinc-400">
            <label className="flex items-center gap-1">
              DC
              <input type="number" min={8} max={30} value={dc} onChange={(e) => setDc(Number(e.target.value))} className={num} />
            </label>
            <select value={saveAbility} onChange={(e) => setSaveAbility(e.target.value as AbilityKey)} className={sel}>
              {ABILITIES.map((a) => <option key={a} value={a}>{ABILITY_NAMES[a]}豁免</option>)}
            </select>
            <label className="flex items-center gap-1">
              傷害
              <input value={saveDice} onChange={(e) => setSaveDice(e.target.value)} className={`w-20 ${num} ${diceOk(saveDice) ? '' : 'border-red-500'}`} />
            </label>
            <select value={saveType} onChange={(e) => setSaveType(e.target.value as DamageType)} className={sel}>
              {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <label className="flex items-center gap-1">
              每回合
              <input type="number" min={1} max={6} value={saveCount} onChange={(e) => setSaveCount(Number(e.target.value))} className={num} />
              次
            </label>
            <Toggle checked={half} onChange={setHalf} label="豁免成功傷害減半" />
          </div>
        )}
      </div>

      {/* 角色的防禦選項 */}
      <div className="mt-2 space-y-2 rounded-md bg-sky-500/5 px-2 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sky-300/90">防禦選項</span>
          {wildForms.length > 0 && (
            <select value={wildForm?.id ?? ''} onChange={(e) => setWildId(e.target.value)} className={sel}>
              <option value="">角色本體</option>
              {wildForms.map((f) => <option key={f.id} value={f.id}>荒野形態：{f.name}</option>)}
            </select>
          )}
          <select value={effReaction} onChange={(e) => setReaction(e.target.value as ReactionId)} className={sel}>
            {reactions.filter((r) => !wildForm || formReactions.includes(r)).map((r) => (
              <option key={r} value={r}>
                反應：{REACTION_NAMES[r]}
                {r === 'shield' && !knowsShield ? '（未習得）' : ''}
                {r === 'duellist' ? `（AC +${ch.profBonus}）` : ''}
                {r === 'deflect' && c.deflectAvg !== undefined ? `（平均 −${c.deflectAvg}）` : ''}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1 text-zinc-400">
            其他 AC
            <select value={extraAc} onChange={(e) => setExtraAc(Number(e.target.value))} className={sel}>
              {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>+{n}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {c.rage && <Toggle checked={rage} onChange={setRage} label="狂暴（物理抗性、力量豁免優勢）" />}
          {c.rage && c.wildheart && <Toggle checked={bear} onChange={setBear} label="蠻熊之心（心靈以外全抗）" disabled={!rage} />}
          {c.bladesongAc && !wildForm && <Toggle checked={bladesong} onChange={setBladesong} label={`劍歌（AC +${c.bladesongAc}）`} />}
          {c.dualWielder && !wildForm && <Toggle checked={dualWield} onChange={setDualWield} label="雙持（雙持客 AC +1）" />}
          <Toggle checked={haste} onChange={setHaste} label="加速（AC +2）" />
          <Toggle checked={faith} onChange={setFaith} label="虔誠護盾（AC +2）" />
          <Toggle checked={blur} onChange={setBlur} label="朦朧術（攻擊具劣勢）" />
          <Toggle checked={dodge} onChange={setDodge} label="閃避（攻擊劣勢、敏捷豁免優勢）" />
          {c.displacement && !wildForm && <Toggle checked={displace} onChange={setDisplace} label="移位斗篷（攻擊劣勢直到你受傷）" />}
          {c.arcanicDefence !== undefined && !wildForm && (
            <Toggle
              checked={arcanic}
              onChange={setArcanic}
              label={`極效防禦長袍：保持專注（AC +1、豁免 ${c.arcanicDefence >= 0 ? '+' : ''}${c.arcanicDefence}）`}
            />
          )}
          {condResists.map((r, i) => (
            <Toggle
              key={i}
              checked={!!condOn[i]}
              onChange={(v) => setCondOn((o) => ({ ...o, [i]: v }))}
              label={condLabel(r, incomingType)}
            />
          ))}
        </div>
        {wildForm && wildStats && (
          <div className="text-zinc-500">
            {wildForm.name}：AC <b className="text-zinc-300">{wildStats.ac}</b>・生命值 <b className="text-zinc-300">{wildStats.hp}</b>
            （歸零後變回原形，本體 {ch.hp}）・力量／敏捷／體質豁免改用形態屬性；裝備效果不生效，不能施放護盾術
            {wildForm.resist && <>・{wildForm.resist.map((r) => `${r.types.join('、')}${r.nonMagical ? '（非魔法）' : ''}抗性`).join('、')}</>}
            {wildForm.immune && <>・{wildForm.immune.join('、')}免疫</>}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 text-zinc-400">
          <label className="flex items-center gap-1">
            臨時生命值
            <input type="number" min={0} max={200} value={tempHp} onChange={(e) => setTempHp(Math.max(0, Number(e.target.value)))} className={num} />
          </label>
          {tempHints.length > 0 && (
            <span className="text-zinc-500">
              {tempHints.map((t) => t.name).join('、')}（見防禦面板）
            </span>
          )}
        </div>
      </div>

      {/* 結果 */}
      {result ? (
        <div className="mt-3 rounded-lg bg-zinc-800/70 px-3 py-2">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-zinc-400">每回合期望承傷</span>
            <span className="text-2xl font-bold text-rose-300">{fmt1(result.dmg)}</span>
          </div>
          <div className="mt-1 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded bg-zinc-900/60 py-1">
              <div className="text-zinc-500">有效 HP</div>
              <div className="text-sm font-semibold text-zinc-200">{ehp}</div>
            </div>
            <div className="rounded bg-zinc-900/60 py-1">
              <div className="text-zinc-500">預估撐幾回合</div>
              <div className="text-sm font-semibold text-zinc-200">{Number.isFinite(rounds) ? fmt1(rounds) : '∞'}</div>
            </div>
            <div className="rounded bg-zinc-900/60 py-1">
              <div className="text-zinc-500">{mode === 'attack' ? '敵人命中率' : '豁免失敗率'}</div>
              <div className="text-sm font-semibold text-zinc-200">{Math.round(result.pHit * 100)}%</div>
            </div>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            {mode === 'attack' ? `AC ${defender(false).ac}・每次命中平均 ${fmt1(result.perHit)}` : `豁免 ${fmtMod(defender(false).saveBonus[saveAbility])}・失敗時平均 ${fmt1(result.perHit)}`}
            {result.notes.map((n, i) => <span key={i}>・{n}</span>)}
            {hasOptions && bareResult && <span>・不用防禦選項為 {fmt1(bareResult.dmg)}</span>}
          </div>
          <button
            onClick={saveCompare}
            disabled={!curve || compareCount >= MAX_COMPARE}
            title={compareCount >= MAX_COMPARE ? `最多比較 ${MAX_COMPARE} 組，先刪除一組` : '把目前的 Build、敵人與防禦設定存成一條曲線'}
            className="mt-1 rounded bg-zinc-700/60 px-2 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ＋ 加入比較（{compareCount}/{MAX_COMPARE}）
          </button>
          {deathSaves.length > 0 && (
            <div className="mt-1 text-[11px] text-zinc-500">
              倒地保護：{deathSaves.map((t) => t.name).join('、')}（生命值歸零時恢復 1 點，未計入回合數）
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 text-xs text-red-300">傷害骰格式不正確（例如 2d6+3）。</div>
      )}

      {/* 折線圖 */}
      {chartData.length > 0 && (
        <div className="mt-3 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 8, bottom: 0, left: -24 }}>
              <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
              <XAxis dataKey="x" stroke="#52525b" fontSize={10} tickLine={false} height={34}
                label={{ value: xLabel, position: 'insideBottom', offset: 0, fill: '#52525b', fontSize: 10 }} />
              <YAxis stroke="#52525b" fontSize={10} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: '#a1a1aa' }}
                formatter={(v, name) => [`${v}`, name === 'dmg' ? '目前設定' : '不用防禦選項']}
                labelFormatter={(l) => `${xLabel} ${l}`}
              />
              {hasOptions && (
                <Legend
                  verticalAlign="top" height={18} iconSize={8} wrapperStyle={{ fontSize: 10 }}
                  formatter={(v) => (v === 'dmg' ? '目前設定' : '不用防禦選項')}
                />
              )}
              <ReferenceLine x={mode === 'attack' ? atkBonus : dc} stroke="#f43f5e" strokeDasharray="4 2" />
              {hasOptions && <Line type="monotone" dataKey="bare" stroke="#71717a" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />}
              <Line type="monotone" dataKey="dmg" stroke="#fb7185" strokeWidth={2} dot={{ r: 2, fill: '#fb7185' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="mt-2 text-[11px] leading-4 text-zinc-600">
        簡化模型：以平均傷害計算；反應每回合一次；護盾術在會被命中、但 AC +5 就能擋下時才施放。已計入裝備的 AC、豁免、抗性、減傷與免疫致命一擊；豁免型法術一律視為對抗法術。
      </p>
    </div>
    <ComparePanel kind={cmpKind} current={curve} currentEhp={ehp} />
    </>
  );
}

const fmtMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

function condLabel(r: ResistanceEntry, incoming: DamageType) {
  if (r.source === '防衛靈光') return '防衛靈光（法術傷害抗性）';
  if (r.types.length === 0) return `${r.source}（選${incoming}抗性）`;
  return `${r.source}（${r.types.join('、')}抗性${r.note ? `，${r.note}` : ''}）`;
}

function Toggle({ checked, onChange, label, disabled }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean;
}) {
  return (
    <label className={`flex items-center gap-1.5 ${disabled ? 'opacity-40' : 'cursor-pointer'} text-zinc-300`}>
      <input
        type="checkbox" checked={checked} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-rose-500"
      />
      {label}
    </label>
  );
}
