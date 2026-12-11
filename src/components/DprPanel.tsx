import { useMemo, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import type { DerivedCharacter } from '../engine/derive';
import type { BuildState } from '../store/build';
import { diceAvg, parseDice } from '../engine/dice';
import { weaponDpr, spellDpr, smiteDice, type AdvState, type SmiteMode, type DamageTypeMod } from '../engine/dpr';
import { WEAPONS, WEAPON_MAP, type WeaponDef } from '../data/weapons';
import { SPELL_MAP } from '../data/spells';
import type { SpellDef } from '../types';
import { CONCENTRATION_BUFFS, SMITE_SPELLS, smiteSpellDice } from '../data/weaponBuffs';
import { encodeBuild } from '../store/share';
import { useCompareStore, COMPARE_AC, MAX_COMPARE, compareName } from '../store/compare';
import ComparePanel from './ComparePanel';
import { TWINNABLE } from '../data/classOptions';
import { ITEM_MAP, type ItemDef } from '../data/items';
import { resolveGear } from '../engine/gear';
import { gearAttackEffects, gearSpellEffects } from '../engine/gearDamage';
import { wildShapeInfo, availableForms, formStats, formAttack, type FormStats, type FormAttack } from '../engine/wildShape';
import { WILD_SHAPE_SPECIALS, type WildShapeForm } from '../data/wildShapes';
import { WEAPON_ACTIONS_BY_BASE, WEAPON_ACTION_MAP, type WeaponActionDef } from '../data/weaponActions';

const fmtMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

type Mode = 'weapon' | 'spell' | 'wild';
type FightingStyle = 'none' | 'archery' | 'duelling' | 'gwf' | 'twf';

const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const round1 = (n: number) => Math.round(n * 10) / 10;
const STYLE_LABEL: Record<FightingStyle, string> = {
  none: '', archery: '箭術', duelling: '對決', gwf: '巨武器戰鬥', twf: '雙武器戰鬥',
};

export default function DprPanel({ ch, build }: { ch: DerivedCharacter; build: BuildState }) {
  const [mode, setMode] = useState<Mode>('weapon');
  const [targetAC, setTargetAC] = useState(15);
  const [adv, setAdv] = useState<AdvState>('normal');

  // 武器模式
  // 有裝備特殊武器（影響屬性的物品）時預設用它
  const [weaponId, setWeaponId] = useState(() =>
    build.equipment?.weapon ? 'equipped' : build.equipment?.ranged ? 'equipped-ranged' : 'greatsword',
  );
  // 裝備的條件傷害開關（物品 id:序號）
  const [condOn, setCondOn] = useState<Record<string, boolean>>({});
  const [useSpellmight, setUseSpellmight] = useState(false);
  const [weaponBonus, setWeaponBonus] = useState(0);
  // 戰鬥風格：建構器職業區選的（可同時有多種，如勇士 10 級），各自依條件套用
  const styleSet = useMemo(() => new Set(ch.passives.filter((x) => x.startsWith('fs-')).map((x) => x.slice(3))), [ch.passives]);
  const hasStyle = (x: FightingStyle) => styleSet.has(x);
  const styleNames = (['archery', 'duelling', 'gwf', 'twf'] as FightingStyle[]).filter(hasStyle).map((x) => STYLE_LABEL[x]);
  const [useRage, setUseRage] = useState(false);
  const [usePowerAttack, setUsePowerAttack] = useState(false); // GWM / 神射手
  const [buffId, setBuffId] = useState('');
  const [buffSlot, setBuffSlot] = useState(0);
  const [smiteSpellId, setSmiteSpellId] = useState('');
  const [smiteSpellSlot, setSmiteSpellSlot] = useState(0);
  const [useChaWeapon, setUseChaWeapon] = useState(true);
  const [useFangs, setUseFangs] = useState(false);
  const [honourMode, setHonourMode] = useState(false);
  const [useManifest, setUseManifest] = useState(true);
  const [rawBonusAttacks, setBonusAttacks] = useState(0);
  // 副手攻擊（雙持）：附贈行動選單的 -1
  const [offhandId, setOffhandId] = useState('dagger');
  const [offhandBonus, setOffhandBonus] = useState(0);
  // 職業與子職業特性的開關
  const [sneakOn, setSneakOn] = useState(true);
  const [assassinate, setAssassinate] = useState(false);
  const [manoeuvres, setManoeuvres] = useState(0);
  const [actionSurge, setActionSurge] = useState(false);
  const [flourish, setFlourish] = useState(false);
  const [hexCurse, setHexCurse] = useState(false);
  const [colossus, setColossus] = useState(false);
  const [horde, setHorde] = useState(false);
  // 轟鳴劍：攻擊動作中的一次攻擊改用戲法（遊戲 Target_BoomingBlade，武器攻擊擲骰，可配合額外攻擊）
  const [booming, setBooming] = useState<'off' | 'hit' | 'move'>('off');
  const canBoom = !!ch.spellStats['booming-blade'];
  const [tiger, setTiger] = useState(false);
  const [symbiotic, setSymbiotic] = useState(false);
  const [cleaver, setCleaver] = useState(false);
  const [dreadAmbush, setDreadAmbush] = useState(false);
  const [arcaneShot, setArcaneShot] = useState(false);
  const [murderAura, setMurderAura] = useState(false);
  const [precision, setPrecision] = useState(0);
  const [reaction, setReaction] = useState(false);
  const [riposte, setRiposte] = useState(false);
  const [useWarMagic, setUseWarMagic] = useState(false);
  // 武器動作：取代攻擊動作的那一個、劈砍目標數、備戰、準備
  const [actionId, setActionId] = useState('');
  const [cleaveTargets, setCleaveTargets] = useState(2);
  const [braceOn, setBraceOn] = useState(false);
  const [prepareOn, setPrepareOn] = useState(false);
  const [smiteMode, setSmiteMode] = useState<SmiteMode | 'none'>('none');
  const [smiteSlot, setSmiteSlot] = useState(1);
  const [smiteVsUndead, setSmiteVsUndead] = useState(false);

  // 荒野形態模式
  const [wildFormId, setWildFormId] = useState('');

  // 法術模式
  const [spellId, setSpellId] = useState('fire-bolt');
  const [slotLevel, setSlotLevel] = useState(0);
  const [saveBonus, setSaveBonus] = useState(3);
  const [useTwinned, setUseTwinned] = useState(false);
  const [useHeightened, setUseHeightened] = useState(false);
  const [quickId, setQuickId] = useState('');
  const [quickSlot, setQuickSlot] = useState(0);
  // 苦痛魔爆是魔能祈喚：選了就一直生效
  const agonizing = ch.invocations.includes('agonizing-blast');
  const [targetWet, setTargetWet] = useState(false);
  const [useWrath, setUseWrath] = useState(false);

  // 半身人幸運：攻擊擲骰擲出 1 時重擲（遊戲 Halfling_Lucky）
  const luck = build.raceId === 'halfling';
  /* ---------- 從 Build 自動偵測 ---------- */
  const detect = useMemo(() => {
    const names = ch.features.map((f) => f.name);
    // 子職業的額外攻擊（劍刃學院、勇氣學院、劍歌 6 級）不在職業特性表，另外判斷；額外攻擊不疊加
    const subclassExtra = ch.classLevels.some(
      (c) =>
        c.level >= 6 &&
        ((c.classId === 'bard' && (c.subclassId === 'swords' || c.subclassId === 'valour')) ||
          (c.classId === 'wizard' && c.subclassId === 'bladesinging')),
    );
    const attacks = names.includes('精通額外攻擊') ? 3 : names.includes('額外攻擊') || subclassExtra ? 2 : 1;
    const rogue = ch.classLevels.find((c) => c.classId === 'rogue');
    const sneakDice = rogue ? `${Math.ceil(rogue.level / 2)}d6` : '';
    const champion = ch.classLevels.some((c) => c.subclassId === 'champion');
    const barb = ch.classLevels.find((c) => c.classId === 'barbarian');
    const monk = ch.classLevels.find((c) => c.classId === 'monk');
    const paladin = ch.classLevels.find((c) => c.classId === 'paladin');
    const warlock = ch.classLevels.find((c) => c.classId === 'warlock');
    const feats = build.levels.map((l) => l.featId).filter(Boolean) as string[];
    const sub = (cls: string, id: string, lvl: number) =>
      ch.classLevels.some((c) => c.classId === cls && c.subclassId === id && c.level >= lvl);
    const ranger = ch.classLevels.find((c) => c.classId === 'ranger');
    const fighter = ch.classLevels.find((c) => c.classId === 'fighter');
    const bard = ch.classLevels.find((c) => c.classId === 'bard');
    const battleMaster = sub('fighter', 'battle-master', 3);
    const martialAdept = feats.includes('martial-adept');
    return {
      // 叢集牧者：每回合第一次命中 +1d6（遊俠 11 級壯大叢集 1d8；遊戲 LevelMapValue GatheredSwarm）
      swarmDice: sub('ranger', 'swarmkeeper', 3) ? (ranger!.level >= 11 ? '1d8' : '1d6') : '',
      // 蜂聚叢集的種類決定傷害類型（遊戲 Interrupt_GatheredSwarm_*_Attack）
      swarmKind: ch.passives.includes('swarm-bee') ? '蜜蜂軍團，穿刺'
        : ch.passives.includes('swarm-jellyfish') ? '水母雲，閃電'
          : ch.passives.includes('swarm-moth') ? '飛蛾疾風，心靈' : '',
      assassin: sub('rogue', 'assassin', 3),
      // 戰鬥大師卓越骰子 d8（戰士 10 級 d10），4 顆、7 級 5 顆；戰技專家專長 +1 顆（只有專長時 d6）
      supDie: battleMaster ? (fighter!.level >= 10 ? '1d10' : '1d8') : martialAdept ? '1d6' : '',
      supCount: (battleMaster ? (fighter!.level >= 7 ? 5 : 4) : 0) + (martialAdept ? 1 : 0),
      actionSurge: !!fighter && fighter.level >= 2,
      // 劍刃學院華舞：每回合一次，命中 + 詩人激勵骰（d6，5 級 d8，10 級 d10）
      flourishDie: sub('bard', 'swords', 3) ? (bard!.level >= 10 ? '1d10' : bard!.level >= 5 ? '1d8' : '1d6') : '',
      // 牧師 8 級神聖打擊（生命、自然、風暴、詭術、戰爭、死亡領域）：每回合第一次武器命中 +1d8
      divineStrike: ch.classLevels.some(
        (c) => c.classId === 'cleric' && c.level >= 8 &&
          ['life', 'nature', 'tempest', 'trickery', 'war', 'death'].includes(c.subclassId ?? ''),
      ),
      // 知識、光明領域 8 級預兆施法：牧師戲法傷害 + 感知調整值
      potentSpellcasting: sub('cleric', 'knowledge', 8) || sub('cleric', 'light', 8),
      hexbladeCurse: warlock?.subclassId === 'hexblade',
      // 棄誓者 7 級仇恨靈光：近戰武器傷害 + 魅力調整值（至少 1）
      auraOfHate: sub('paladin', 'oathbreaker', 7),
      // 獵人的獵物（3 級三選一）
      colossusOk: sub('ranger', 'hunter', 3) && ch.passives.includes('prey-colossus'),
      hordeBreaker: sub('ranger', 'hunter', 3) && ch.passives.includes('prey-horde'),
      giantKiller: sub('ranger', 'hunter', 3) && ch.passives.includes('prey-giant'),
      // 野獸面貌：老虎（對流血或中毒的目標，攻擊擲骰 + 力量調整值）
      tigerAspect: ch.passives.includes('aspect-tiger'),
      symbioticOk: sub('druid', 'spores', 2),
      cleaverOk: sub('barbarian', 'giant', 6),
      dreadAmbusher: sub('ranger', 'gloom-stalker', 3),
      stalkersFlurry: sub('ranger', 'gloom-stalker', 11),
      arcaneShotOk: sub('fighter', 'arcane-archer', 3),
      empoweredEvocation: sub('wizard', 'evocation', 10),
      potentCantrip: sub('wizard', 'evocation', 6),
      dualWielder: feats.includes('dual-wielder'),
      polearmMaster: feats.includes('polearm-master'),
      // 奧法騎士 7 級戰鬥魔法：以動作施放戲法後，附贈行動武器攻擊
      warMagic: sub('fighter', 'eldritch-knight', 7),
      battleMaster,
      // 精準攻擊、反擊要在戰技中選到（戰鬥大師或戰技專家專長）
      precisionOk: (battleMaster || martialAdept) && ch.passives.includes('man-precision'),
      riposteOk: (battleMaster || martialAdept) && ch.passives.includes('man-riposte'),
      bhaalistArmour: build.equipment?.body === 'bhaalist-armour',
      attacks,
      sneakDice,
      critRange: champion ? 19 : 20,
      brutalDies: (barb && barb.level >= 9 ? 1 : 0) + (build.raceId === 'half-orc' ? 1 : 0),
      rageBonus: barb ? (barb.level >= 9 ? 3 : 2) : 0,
      hasBarb: !!barb,
      // 遊戲 LevelMapValue(MartialArts)，依武僧等級：1～2 級 d4、3～8 級 d6、9～12 級 d8
      monkDie: monk ? (monk.level >= 9 ? '1d8' : monk.level >= 3 ? '1d6' : '1d4') : '1d4',
      hasMonk: !!monk,
      improvedSmite: paladin && paladin.level >= 11,
      canSmite: !!paladin && paladin.level >= 2,
      hasGwm: feats.includes('great-weapon-master'),
      hasSharpshooter: feats.includes('sharpshooter'),
      hasWarlock: !!warlock && warlock.level >= 2,
      // 飲命者（魔能祈喚，魔導士 12 級）：近戰武器攻擊命中 + 魅力調整值黯蝕傷害
      lifedrinker: ch.invocations.includes('lifedrinker'),
      // 咒劍士 1 級起、刃之魔契 3 級起：以魅力進行武器攻擊
      chaWeapon: !!warlock && (warlock.subclassId === 'hexblade' || warlock.pactBoon === 'blade'),
      hexblade: warlock?.subclassId === 'hexblade',
      // 刃之魔契 5 級加深魔契：魔契武器額外攻擊（不與其他來源疊加）
      pactExtraAttack: warlock?.pactBoon === 'blade' && warlock.level >= 5,
      hasSavage: feats.includes('savage-attacker'),
      hasTavernBrawler: feats.includes('tavern-brawler'),
      // 散打宗 6 級：肉身／心靈／靈魂具現（三選一開啟），徒手命中 +1d4 + 感知調整值
      manifestation: monk?.subclassId === 'open-hand' && monk.level >= 6,
      // 盜賊 3 級快手：每回合多一個附贈行動
      fastHands: rogue?.subclassId === 'thief' && rogue.level >= 3,
      // 風暴領域 2 級引導神力「毀滅狂怒」：閃電、雷鳴傷害骰取最大值
      destructiveWrath: ch.classLevels.some((c) => c.classId === 'cleric' && c.subclassId === 'tempest' && c.level >= 2),
    };
  }, [ch, build]);

  // 3、4 次附贈行動攻擊需要盜賊快手（兩個附贈行動）
  // 副手攻擊（-1）也用掉附贈行動，算一次附贈行動攻擊
  // 附贈行動選單的負值：-1 副手攻擊、-2 長柄致命一擊！、-3 巨武器大師附贈攻擊、-4 附贈行動的武器動作
  const bonusMode = rawBonusAttacks < 0 ? rawBonusAttacks : 0;
  const useOffhand = bonusMode === -1;
  const bonusAttacks =
    bonusMode === -1 || bonusMode === -2 || bonusMode === -4 ? 1
      : bonusMode === -3 ? 0
        : detect.fastHands ? rawBonusAttacks : Math.min(rawBonusAttacks, 2);
  // 副手武器：輕型單手近戰武器；有雙持客則任何單手近戰武器
  const offhandOpts = useMemo(
    () => WEAPONS.filter((w) => !w.ranged && w.id !== 'unarmed' && !w.twoHanded && (detect.dualWielder || w.light)),
    [detect.dualWielder],
  );
  const offWeapon = offhandOpts.find((w) => w.id === offhandId) ?? offhandOpts[0];

  // 擁有的法術位環數（共用法術位＋魔契法術位）
  const ownedSlotLevels = useMemo(
    () =>
      [1, 2, 3, 4, 5, 6].filter(
        (n) => (ch.sharedSlots[n - 1] ?? 0) > 0 || ch.pactSlots?.slotLevel === n,
      ),
    [ch.sharedSlots, ch.pactSlots],
  );
  const slotCount = (n: number) =>
    (ch.sharedSlots[n - 1] ?? 0) + (ch.pactSlots?.slotLevel === n ? ch.pactSlots.slots : 0);
  const effSmiteSlot = ownedSlotLevels.includes(smiteSlot) ? smiteSlot : ownedSlotLevels[0];

  // ---- 法術增益（專注增益＋重擊法術）----
  const knownSpell = (id: string) => id in ch.spellStats;
  // 可施放的環數：種族固定環數、擁有的法術位；未習得（隊友施放）則任何環數
  const castLevels = (id: string): number[] => {
    const s = SPELL_MAP[id];
    if (!s) return [];
    const fixed = ch.spellStats[id]?.fixedLevel;
    if (fixed) return [fixed];
    const all = [1, 2, 3, 4, 5, 6].filter((n) => n >= s.level);
    if (!knownSpell(id)) return all;
    const owned = ownedSlotLevels.filter((n) => n >= s.level);
    return owned.length > 0 ? owned : [s.level];
  };

  // 幽影之刃：學會才能選，以最高可用環數施放（2 環 2d8、3–4 環 3d8、5–6 環 4d8）
  const shadowBladeTop = knownSpell('shadow-blade') ? Math.max(...castLevels('shadow-blade')) : 0;
  const shadowBlade = useMemo((): WeaponDef | undefined => {
    if (!shadowBladeTop) return undefined;
    const n = shadowBladeTop >= 5 ? 4 : shadowBladeTop >= 3 ? 3 : 2;
    return {
      id: 'shadow-blade', name: `幽影之刃（${shadowBladeTop} 環）`, nameEn: 'Shadow Blade',
      dice: `${n}d8`, ability: 'finesse', damageType: '心靈', light: true,
    };
  }, [shadowBladeTop]);
  // 裝備欄的具名武器：主手（equipped）與遠程武器欄（equipped-ranged）
  const mainId = build.equipment?.weapon;
  const rangedId = build.equipment?.ranged;
  const equipOpts = useMemo(() => {
    const out: { key: string; item: ItemDef; weapon: WeaponDef }[] = [];
    for (const [key, id] of [['equipped', mainId], ['equipped-ranged', rangedId]] as const) {
      const item = id ? ITEM_MAP[id] : undefined;
      const base = item?.weapon ? WEAPON_MAP[item.weapon.base] : undefined;
      if (item && base) out.push({ key, item, weapon: { ...base, id: key, name: item.name } });
    }
    return out;
  }, [mainId, rangedId]);
  const equipSel = equipOpts.find((o) => o.key === weaponId);
  const effWeaponId =
    (weaponId === 'shadow-blade' && !shadowBlade) || (weaponId.startsWith('equipped') && !equipSel) ? 'greatsword' : weaponId;
  // 特殊武器的附魔固定，不用手動選
  const effBonus = equipSel ? equipSel.item.weapon?.bonus ?? 0 : weaponBonus;
  const weapon =
    effWeaponId === 'shadow-blade' ? shadowBlade : equipSel ? equipSel.weapon : WEAPON_MAP[effWeaponId];
  // 身上非武器的物品（頭盔、手套…）；沒在用的具名武器不算
  // 武器擅長與武器動作（徒手、幽影之刃沒有武器動作；魔契武器視為擅長）
  const profSet = useMemo(() => new Set(ch.weaponProfs), [ch.weaponProfs]);
  const actionBase =
    weaponId === 'unarmed' || effWeaponId === 'shadow-blade'
      ? undefined
      : equipSel?.item.weapon?.base ?? effWeaponId;
  const pactWeapon = detect.chaWeapon && useChaWeapon && weaponId !== 'unarmed';
  const proficient = !actionBase || profSet.has(actionBase) || pactWeapon;
  const weaponActs: WeaponActionDef[] = actionBase
    ? (WEAPON_ACTIONS_BY_BASE[actionBase] ?? []).map((id) => WEAPON_ACTION_MAP[id])
    : [];
  const mainAction = proficient ? weaponActs.find((a) => a.id === actionId && a.cost === 'action') : undefined;
  const bonusAction = proficient ? weaponActs.find((a) => a.cost === 'bonus') : undefined;
  const braceAct = proficient ? weaponActs.find((a) => a.brace) : undefined;
  const prepareAct = proficient ? weaponActs.find((a) => a.prepare) : undefined;
  const gearAll = useMemo(() => resolveGear(build.equipment ?? {}), [build.equipment]);
  const wornItems = useMemo(() => gearAll.items.filter((i) => !i.weapon), [gearAll]);
  // 副手狀態（遊戲 CommonConditions.khn 的 FightingStyle_GreatWeapon／FightingStyle_Dueling 依此判斷）
  const hasShield = gearAll.shieldAc > 0;
  const offItem = build.equipment?.offhand ? ITEM_MAP[build.equipment.offhand] : undefined;
  const offWeaponEquipped = !!offItem && !offItem.shieldAc;
  // 至聖斬只能用於近戰武器攻擊
  const smiteWeaponOk = !!weapon && !weapon.ranged && weaponId !== 'unarmed';
  const smiteActive =
    detect.canSmite && smiteMode !== 'none' && smiteWeaponOk && effSmiteSlot !== undefined;
  const buffDef = CONCENTRATION_BUFFS.find((b) => b.spellId === buffId);
  const buffLevels = buffDef ? castLevels(buffDef.spellId) : [];
  const effBuffSlot = buffLevels.includes(buffSlot) ? buffSlot : buffLevels[0] ?? 1;
  const weaponOnlyBuff = !!buffDef && !['hex', 'hunters-mark'].includes(buffDef.spellId);
  const buffActive = !!buffDef && !(weaponOnlyBuff && weaponId === 'unarmed');

  const smiteSpellDef = SMITE_SPELLS.find((s) => s.spellId === smiteSpellId);
  const smiteSpellLevels = smiteSpellDef ? castLevels(smiteSpellDef.spellId) : [];
  const effSmiteSpellSlot = smiteSpellLevels.includes(smiteSpellSlot)
    ? smiteSpellSlot
    : smiteSpellLevels[0] ?? 1;
  const smiteSpellProblem = !smiteSpellDef
    ? ''
    : weaponId === 'unarmed'
      ? '重擊法術只能用在武器攻擊。'
      : weapon?.ranged && !smiteSpellDef.ranged
        ? '這個重擊法術只能用在近戰武器攻擊。'
        : buffDef && smiteSpellDef.concentration
          ? '專注增益與這個重擊法術都需要專注，同時只能維持一個，重擊法術不計入。'
          : '';
  const smiteSpellActive = !!smiteSpellDef && !smiteSpellProblem;

  const hasFangs = 'fangs-of-the-fire-snake' in ch.spellStats;
  const fangsActive = hasFangs && useFangs && weaponId === 'unarmed';

  /* ---------- 武器 DPR ---------- */
  const weaponResult = useMemo(() => {
    if (!weapon || ch.totalLevel === 0) return null;
    const chaWeapon = detect.chaWeapon && useChaWeapon && weaponId !== 'unarmed';
    // 火蛇利牙是獨立的動作，不是攻擊動作：只打一次（+1d10 火焰），之後的附贈行動徒手打擊 +1d4 火焰
    const fangs = fangsActive;
    const unarmed = weaponId === 'unarmed';
    // 刃之魔契加深魔契的額外攻擊：一般難度下與其他職業的額外攻擊接續觸發（共 3 次），
    // 榮譽模式的版本（遊戲 Honour 資料夾的 ThirstingBlade_Blade）加了限制，不會疊加
    const baseAttacks = fangs
      ? 1
      : chaWeapon && detect.pactExtraAttack
        ? honourMode || detect.attacks < 2 ? Math.max(detect.attacks, 2) : detect.attacks + 1
        : detect.attacks;
    // 動作如潮：多一個動作，攻擊次數加倍；懼怖伏兵：戰鬥第一回合多攻擊一次
    const surge = actionSurge && detect.actionSurge && !fangs;
    const dread = dreadAmbush && detect.dreadAmbusher && !fangs;
    // 滅族者：以動作攻擊（觸發額外攻擊），再對 1.5 公尺內的另一個生物免費攻擊一次（每回合一次）
    const hordeOn = horde && detect.hordeBreaker && !fangs && !unarmed;
    const attacks = baseAttacks * (surge ? 2 : 1) + (dread ? 1 : 0) + (hordeOn ? 1 : 0);
    // 武僧武器（遊戲 IsMonkWeaponAttack：擅長且不是雙手武器；兩用武器雙手持用仍算）：
    // 敏捷高於力量時用敏捷（MartialArts_DextrousUnarmedAttacks），傷害骰取武藝骰與武器骰較高者（bg3.wiki〈Monk〉）
    // 遠程武器是否適用 bg3.wiki 沒寫明，只算近戰
    const monkWeapon = detect.hasMonk && !unarmed && !weapon.ranged && !weapon.twoHanded && proficient;
    const abilityMod = chaWeapon
      ? ch.mods.CHA
      : monkWeapon || weapon.ability === 'finesse' ? Math.max(ch.mods.STR, ch.mods.DEX)
        : weapon.ability === 'STR' ? ch.mods.STR
          : ch.mods.DEX;

    // 兩用武器：副手沒有武器也沒有盾牌時雙手持用，用雙手傷害骰（遊戲 FightingStyle_GreatWeapon）
    const offhandBusy = hasShield || useOffhand || offWeaponEquipped;
    const twoHandGrip = !unarmed && !weapon.ranged && (!!weapon.twoHanded || (!!weapon.versatileDice && !offhandBusy));
    const versatileTwo = twoHandGrip && !weapon.twoHanded && !!weapon.versatileDice;
    const ownDice = versatileTwo ? weapon.versatileDice! : weapon.dice;
    const martialDie = monkWeapon && diceAvg(parseDice(detect.monkDie)) > diceAvg(parseDice(ownDice));
    const dice = unarmed || martialDie ? detect.monkDie : ownDice;
    // 巨武器戰鬥：雙手持用的近戰武器（含雙手持用的兩用武器）
    const gwfOk = hasStyle('gwf') && twoHandGrip;
    // 巨武器大師（重型近戰）／神射手（遠程）：−5 命中、+10 傷害
    const powerAvailable = weapon.ranged ? detect.hasSharpshooter : detect.hasGwm && !!weapon.heavy;
    const powerAttackOk = usePowerAttack && powerAvailable;

    let flat = abilityMod + effBonus;
    if (useRage && detect.hasBarb && !weapon.ranged) flat += detect.rageBonus;
    // 對決（遊戲 FightingStyle_Dueling）：單手近戰武器、副手沒有武器；兩用武器要持盾（否則視為雙手持用）
    const duelOk = hasStyle('duelling') && !unarmed && !weapon.ranged && !weapon.twoHanded &&
      !useOffhand && !offWeaponEquipped && (!weapon.versatileDice || hasShield);
    if (duelOk) flat += 2;
    // 咒劍詛咒（遊戲 HexbladesCurse）：對被詛咒的目標傷害 + 擅長加值、致命一擊所需點數 −1
    const curse = hexCurse && detect.hexbladeCurse;
    if (curse) flat += ch.profBonus;
    // 仇恨靈光（遊戲 AURA_OF_HATE）：近戰武器攻擊 + 魅力調整值（至少 1）
    const hate = detect.auraOfHate && !weapon.ranged && !unarmed;
    if (hate) flat += Math.max(1, ch.mods.CHA);

    // 未擅長：攻擊擲骰不加擅長加值
    let atkBonus = abilityMod + (proficient ? ch.profBonus : 0) + effBonus + ch.itemAttackBonus;
    const tigerOn = tiger && detect.tigerAspect;
    if (tigerOn) atkBonus += ch.mods.STR;
    if (hasStyle('archery') && weapon.ranged) atkBonus += 2;

    // 裝備：致命一擊範圍、附加傷害、條件傷害
    const gearFx = gearAttackEffects(wornItems, equipSel?.item, {
      unarmed, ranged: !!weapon.ranged, mods: ch.mods, profBonus: ch.profBonus, adv, condOn,
    });
    atkBonus += gearFx.attackBonus;
    flat += gearFx.flat;
    const critRange = Math.max(2, detect.critRange - gearFx.critBonus - (curse ? 1 : 0));

    const perHit: string[] = [...gearFx.perHitDice];
    // 酒館毆鬥者（遊戲 TavernBrawler）：近戰徒手攻擊的命中與傷害再加一次力量調整值
    const tavern = detect.hasTavernBrawler && unarmed;
    if (tavern) {
      atkBonus += ch.mods.STR;
      flat += ch.mods.STR;
    }
    // 散打宗具現：徒手命中 +1d4 + 感知調整值
    const manifest = detect.manifestation && useManifest && unarmed;
    if (manifest) {
      perHit.push('1d4');
      flat += ch.mods.WIS;
    }
    // 兇蠻打手只影響近戰武器（徒手不是武器）
    const savage = detect.hasSavage && !weapon.ranged && !unarmed;
    // 飲命者（遊戲 IsMeleeWeaponAttack）：固定值，致命一擊不加倍
    const lifedrinker = detect.lifedrinker && !weapon.ranged && !unarmed;
    if (lifedrinker) flat += Math.max(0, ch.mods.CHA);
    // 偷襲需要靈巧或遠程武器
    const sneakOk = !!weapon.ranged || (weapon.ability === 'finesse' && !unarmed);
    if (buffActive && buffDef) {
      if (buffDef.dice) perHit.push(buffDef.dice);
      atkBonus += buffDef.attack?.(effBuffSlot) ?? 0;
      flat += buffDef.damage?.(effBuffSlot) ?? 0;
    }
    if (detect.improvedSmite && !weapon.ranged) perHit.push('1d8');
    // 共生實體（遊戲 SYMBIOTIC_ENTITY）：武器攻擊與近戰徒手攻擊 +1d6 黯蝕
    const symb = symbiotic && detect.symbioticOk;
    if (symb) perHit.push('1d6');
    // 元素戰刃：狂暴時灌注武器 +1d6
    const cleave = cleaver && detect.cleaverOk && useRage && !unarmed;
    if (cleave) perHit.push('1d6');
    // 每回合第一次命中：叢集牧者的蟲群、神聖打擊（武器）、巨像屠夫（武器）
    const onceOnHit: string[] = [];
    if (detect.swarmDice) onceOnHit.push(detect.swarmDice);
    if (detect.divineStrike && !unarmed) onceOnHit.push('1d8');
    const colo = colossus && detect.colossusOk && !unarmed;
    if (colo) onceOnHit.push('1d8');
    // 只加在幾次攻擊：戰技、華舞、奧術射擊、懼怖伏兵
    const partial: { count: number; dice: string }[] = [];
    const manCount = detect.supDie && !unarmed ? Math.min(manoeuvres, attacks) : 0;
    if (manCount > 0) partial.push({ count: manCount, dice: detect.supDie });
    const flour = flourish && !!detect.flourishDie && !unarmed;
    if (flour) partial.push({ count: 1, dice: detect.flourishDie });
    const arcShot = arcaneShot && detect.arcaneShotOk && !!weapon.ranged;
    if (arcShot) partial.push({ count: 1, dice: '2d6' });
    if (dread) partial.push({ count: 1, dice: '1d8' });
    // 刺客暗殺：目標突襲時命中必為致命一擊（目標尚未行動，攻擊具優勢）
    const assassin = assassinate && detect.assassin;
    const effAdv: AdvState = assassin ? 'adv' : adv;
    // 巴爾信徒護甲謀殺靈光：目標對穿刺易傷
    const vuln = detect.bhaalistArmour && murderAura;
    const mainMult = vuln && weapon.damageType === '穿刺' ? 2 : 1;

    // 副手攻擊：主手要是單手近戰武器；沒有雙持客時兩把都要是輕型
    const offhandProblem = !useOffhand
      ? ''
      : unarmed || weapon.ranged || weapon.twoHanded || !offWeapon
        ? '雙持需要主手持單手近戰武器。'
        : !detect.dualWielder && !weapon.light
          ? '沒有雙持客專長時，主手與副手都要是輕型武器。'
          : '';
    let offhand: Parameters<typeof weaponDpr>[0]['offhand'];
    if (useOffhand && !offhandProblem && offWeapon) {
      const offGear = gearAttackEffects(wornItems, undefined, {
        unarmed: false, ranged: false, mods: ch.mods, profBonus: ch.profBonus, adv: effAdv, condOn,
      });
      const offMod = offWeapon.ability === 'STR' ? ch.mods.STR
        : offWeapon.ability === 'DEX' ? ch.mods.DEX : Math.max(ch.mods.STR, ch.mods.DEX);
      // 副手攻擊不加屬性調整值（負值照扣），雙武器戰鬥風格才加
      let oFlat = offhandBonus + (hasStyle('twf') ? offMod : Math.min(0, offMod)) + offGear.flat;
      if (useRage && detect.hasBarb) oFlat += detect.rageBonus;
      if (curse) oFlat += ch.profBonus;
      if (hate) oFlat += Math.max(1, ch.mods.CHA);
      let oAtk = offMod + ch.profBonus + offhandBonus + ch.itemAttackBonus + offGear.attackBonus;
      const oPer = [...offGear.perHitDice];
      if (buffActive && buffDef) {
        if (buffDef.dice) oPer.push(buffDef.dice);
        oAtk += buffDef.attack?.(effBuffSlot) ?? 0;
        oFlat += buffDef.damage?.(effBuffSlot) ?? 0;
      }
      if (detect.improvedSmite) oPer.push('1d8');
      if (symb) oPer.push('1d6');
      offhand = {
        attackBonus: oAtk,
        weaponDice: offWeapon.dice,
        flatBonus: oFlat,
        perHitDice: oPer.join('+'),
        savage: detect.hasSavage,
        critOnlyDamage: offGear.critOnly,
        damageMult: vuln && offWeapon.damageType === '穿刺' ? 2 : 1,
      };
    }
    // 長柄武器大師：觸及武器、長棍、短矛第一次近戰攻擊後，附贈行動 1d4 + 力量或敏捷（魔契武器用魅力）鈍擊
    const baseId = equipSel?.item.weapon?.base ?? weaponId;
    const polearmOk = detect.polearmMaster && !weapon.ranged && !unarmed &&
      (!!weapon.reach || baseId === 'quarterstaff' || baseId === 'spear');
    const polearm = bonusMode === -2 && polearmOk;
    const polearmFlat = flat - abilityMod - effBonus + (chaWeapon ? ch.mods.CHA : Math.max(ch.mods.STR, ch.mods.DEX));
    // 巨武器大師：近戰武器致命一擊後附贈攻擊
    const gwmBonus = bonusMode === -3 && detect.hasGwm && !weapon.ranged && !unarmed;
    // 武器動作（每短休一次）
    const prep = prepareOn && !!prepareAct && !weapon.ranged;
    const prepFlat = prep ? Math.max(1, ch.mods.STR) : 0;
    const brace = braceOn && braceAct?.brace && braceAct.brace.ranged === !!weapon.ranged ? braceAct.brace.threshold : undefined;
    const improvisedFlat = flat - abilityMod - effBonus + Math.max(ch.mods.STR, ch.mods.DEX);
    const actSpec = (a: WeaponActionDef, power: boolean, count = 1) => {
      const pw = power ? 10 : 0;
      if (a.damage === 'plain') {
        return { attackBonus: atkBonus - (power ? 5 : 0), weaponDice: '1d4', flatBonus: 0, perHitDice: '', count };
      }
      if (a.damage === 'improvised') {
        return {
          attackBonus: atkBonus - (power ? 5 : 0), weaponDice: '1d4', flatBonus: improvisedFlat + prepFlat + pw,
          perHitDice: perHit.join('+'), critOnlyDamage: gearFx.critOnly, count,
        };
      }
      return {
        attackBonus: atkBonus - (power ? 5 : 0), weaponDice: dice, flatBonus: flat + prepFlat + pw,
        perHitDice: a.damage === 'half' ? '' : perHit.join('+'),
        rerollLow: gwfOk,
        critOnlyDamage: a.damage === 'half' ? 0 : gearFx.critOnly,
        damageMult: (a.damage === 'half' ? 0.5 : 1) * mainMult,
        count,
      };
    };
    const wAct = mainAction && !!mainAction.ranged === !!weapon.ranged ? mainAction : undefined;
    // 武器動作用掉一個動作：少掉一次攻擊動作的攻擊次數（額外攻擊不適用）
    const mainAttacks = wAct ? Math.max(0, attacks - baseAttacks) : attacks;
    // 轟鳴劍：角色 5 級起命中另加 1d8 雷鳴（11 級 2d8，遊戲 LevelMapValue BoomingBlade）；
    // 目標之後移動再受 1d8／2d8／3d8（BoomingBlade_Walk，1／5／11 級），這部分不隨致命一擊加倍
    const boomOn = booming !== 'off' && canBoom && !weapon.ranged && !unarmed && !fangs && proficient && mainAttacks > 0;
    const boomDice = ch.totalLevel >= 11 ? '2d8' : ch.totalLevel >= 5 ? '1d8' : '';
    const boomMove = ch.totalLevel >= 11 ? '3d8' : ch.totalLevel >= 5 ? '2d8' : '1d8';
    if (boomOn && boomDice) partial.push({ count: 1, dice: boomDice });
    const addBoom = (r: ReturnType<typeof weaponDpr>) =>
      boomOn && booming === 'move' ? { ...r, dpr: r.dpr + r.pHit * diceAvg(parseDice(boomMove)) } : r;
    const bAct = bonusMode === -4 && bonusAction && !!bonusAction.ranged === !!weapon.ranged ? bonusAction : undefined;
    const effBonusAttacks =
      (useOffhand && !offhand) || (bonusMode === -2 && !polearm) || (bonusMode === -4 && !bAct) ? 0 : bonusAttacks;
    // 精準攻擊：攻擊前用卓越骰子加命中
    const precCount = detect.precisionOk && !unarmed ? Math.min(precision, attacks) : 0;
    // 反應攻擊（藉機攻擊等）：近戰；反擊再加卓越骰子
    const reactOn = reaction && !weapon.ranged && !(smiteActive && smiteMode !== 'every');
    const ripo = reactOn && riposte && detect.riposteOk && !unarmed;
    const spellSmite =
      smiteSpellActive && smiteSpellDef
        ? smiteSpellDice(smiteSpellDef, SPELL_MAP[smiteSpellDef.spellId].level, effSmiteSpellSlot)
        : undefined;

    const calcWith = (ac: number, power: boolean) =>
      addBoom(weaponDpr({
        luck,
        attackBonus: atkBonus - (power ? 5 : 0),
        targetAC: ac,
        adv: effAdv,
        critRange,
        attacks: mainAttacks,
        bonusAttacks: effBonusAttacks,
        weaponDice: dice,
        rerollLow: gwfOk,
        savage,
        flatBonus: flat + prepFlat + (power ? 10 : 0),
        perHitDice: perHit.join('+'),
        // 偷襲：需要優勢或盟友在目標旁，劣勢時不能用
        oncePerTurnDice: sneakOk && sneakOn && effAdv !== 'dis' ? detect.sneakDice : '',
        extraCritDies: weapon.ranged ? 0 : detect.brutalDies,
        smite: smiteActive
          ? { mode: smiteMode as SmiteMode, dice: smiteDice(effSmiteSlot!, smiteVsUndead) }
          : undefined,
        smiteSpellDice: spellSmite,
        mainExtraDice: fangs ? '1d10' : undefined,
        bonusExtraDice: fangs ? '1d4' : undefined,
        critOnlyDamage: gearFx.critOnly,
        autoCrit: assassin,
        partialDice: partial,
        onceOnHitDice: onceOnHit,
        offhand: bAct
          ? actSpec(bAct, power)
          : polearm
          ? {
              attackBonus: atkBonus - (power ? 5 : 0),
              weaponDice: '1d4',
              flatBonus: polearmFlat + (power ? 10 : 0),
              perHitDice: perHit.join('+'),
              critOnlyDamage: gearFx.critOnly,
            }
          : offhand,
        missRetry: detect.stalkersFlurry && !fangs,
        damageMult: mainMult,
        precision: precCount > 0 ? { count: precCount, die: detect.supDie } : undefined,
        reactionAttacks: reactOn ? [ripo ? detect.supDie : ''] : [],
        critBonusAttack: gwmBonus,
        actionAttack: wAct ? actSpec(wAct, power, wAct.damage === 'half' ? cleaveTargets : 1) : undefined,
        brace,
      }));
    const calc = (ac: number) => calcWith(ac, powerAttackOk);

    // −5/+10 是否划算：目前 AC 的差值，以及從低 AC 往上仍然划算的最高 AC。
    // 到了只有骰出 20 才命中的極高 AC，+10 又會變回划算，那段沒有實際意義，所以遇到第一個不划算就停。
    let power: { gain: number; breakEven: number | null } | undefined;
    if (powerAvailable) {
      const diff = (ac: number) => calcWith(ac, true).dpr - calcWith(ac, false).dpr;
      let breakEven: number | null = null;
      for (let ac = 1; ac <= 30 && diff(ac) > 0; ac++) breakEven = ac;
      power = { gain: diff(targetAC), breakEven };
    }

    return {
      atkBonus: atkBonus - (powerAttackOk ? 5 : 0),
      calc, result: calc(targetAC), powerAttackOk, chaWeapon, spellSmite, attacks, power, dice, versatileTwo, duelOk, gwfOk, martialDie, monkWeapon,
      tavern, manifest, savage, sneakOk, lifedrinker, gearFx, critRange,
      baseAttacks, surge, dread, curse, hate, symb, cleave, colo, manCount, flour, arcShot, assassin, mainMult,
      offhand, offhandProblem, effBonusAttacks, polearm, polearmOk, gwmBonus, precCount, reactOn, ripo,
      wAct, bAct, brace, prep, prepFlat, mainAttacks, boomOn, boomDice, boomMove,
    };
  }, [hasShield, offWeaponEquipped, luck, booming, canBoom, horde, tiger, mainAction, bonusAction, braceAct, prepareAct, braceOn, prepareOn, cleaveTargets, proficient, bonusMode, precision, reaction, riposte, offWeapon, useOffhand, offhandBonus, sneakOn, assassinate, manoeuvres, actionSurge, flourish, hexCurse, colossus, symbiotic, cleaver, dreadAmbush, arcaneShot, murderAura, wornItems, equipSel, condOn, honourMode, useManifest, fangsActive, weapon, weaponId, effBonus, styleSet, useRage, usePowerAttack, bonusAttacks, adv, targetAC, ch, detect, smiteActive, smiteMode, effSmiteSlot, smiteVsUndead, useChaWeapon, buffActive, buffDef, effBuffSlot, smiteSpellActive, smiteSpellDef, effSmiteSpellSlot]);

  /* ---------- 荒野形態 DPR ---------- */
  const wildInfo = useMemo(() => wildShapeInfo(ch), [ch]);
  const wildForms = useMemo(() => (wildInfo ? availableForms(wildInfo) : []), [wildInfo]);
  // 預設最晚解鎖（通常最強）的形態
  const wildForm =
    wildForms.find((f) => f.id === wildFormId) ?? (wildForms.length > 0 ? wildForms[wildForms.length - 1] : undefined);
  const wildResult = useMemo(() => {
    if (!wildInfo || !wildForm) return null;
    const stats = formStats(wildForm, wildInfo, build.equipment?.elixir);
    const atk = formAttack(wildForm, stats, wildInfo, {
      profBonus: ch.profBonus,
      martialExtraAttack: detect.attacks >= 2,
      tavernBrawler: detect.hasTavernBrawler,
      duelling: hasStyle('duelling'),
    });
    // 兇蠻打手、半獸人兇蠻打擊只對持武器的元素執政官有效（bg3.wiki）；勇士的精通致命一擊有效
    const savage = detect.hasSavage && atk.isWeapon;
    const calc = (ac: number) =>
      weaponDpr({
        attackBonus: atk.attackBonus,
        targetAC: ac,
        adv,
        critRange: detect.critRange,
        attacks: atk.attacks,
        bonusAttacks: 0,
        weaponDice: atk.weaponDice,
        rerollLow: hasStyle('gwf') && wildForm.id === 'myrmidon-water',
        savage,
        flatBonus: atk.flatBonus,
        perHitDice: atk.perHitDice,
        oncePerTurnDice: '',
        extraCritDies: atk.isWeapon && build.raceId === 'half-orc' ? 1 : 0,
      });
    return { form: wildForm, stats, atk, savage, calc, result: calc(targetAC) };
  }, [wildInfo, wildForm, build.equipment?.elixir, build.raceId, ch.profBonus, detect, styleSet, adv, targetAC]);
  const effMode: Mode = mode === 'wild' && !wildResult ? 'weapon' : mode;

  /* ---------- 法術 DPR ---------- */
  // 已選的傷害法術排前面，其次是可用法術表中的其他傷害法術
  const { pickedDamage, otherDamage } = useMemo(() => {
    // 幽影之刃、重擊法術、轟鳴劍是武器攻擊，DPR 在武器模式算
    const isDamage = (s: SpellDef) => !!s.damage && s.damage.type !== '治療' && !s.weaponSpell;
    const pickedIds = new Set(Object.keys(ch.spellStats));
    const lists = ch.spellcasting.map((s) => s.listClassId);
    // SPELL_MAP 含武僧元素修行；未取得的修行不列入
    const all = Object.values(SPELL_MAP).filter(isDamage);
    return {
      pickedDamage: all.filter((s) => pickedIds.has(s.id)),
      otherDamage: all.filter(
        (s) =>
          !pickedIds.has(s.id) &&
          !s.kiCost &&
          !s.tag &&
          (lists.length === 0 || s.classes.some((c) => lists.includes(c))),
      ),
    };
  }, [ch.spellStats, ch.spellcasting]);

  const spell =
    pickedDamage.find((s) => s.id === spellId) ??
    otherDamage.find((s) => s.id === spellId) ??
    pickedDamage[0] ??
    otherDamage[0];
  const spellcaster = ch.spellcasting[0];

  // 只能以目前擁有法術位的環數施放
  const fixedLevel = spell ? ch.spellStats[spell.id]?.fixedLevel : undefined;
  const slotOptions = useMemo(() => {
    if (!spell || spell.level === 0) return [];
    if (fixedLevel) return [fixedLevel];
    const owned = [1, 2, 3, 4, 5, 6].filter(
      (n) => n >= spell.level && ((ch.sharedSlots[n - 1] ?? 0) > 0 || ch.pactSlots?.slotLevel === n),
    );
    return owned.length > 0 ? owned : [spell.level];
  }, [spell, fixedLevel, ch.sharedSlots, ch.pactSlots]);
  const wantedSlot = spell ? Math.max(slotLevel, spell.level) : 0;
  const effSlot = slotOptions.includes(wantedSlot) ? wantedSlot : slotOptions[0] ?? 0;
  const hasSlotForSpell =
    !!spell &&
    spell.level > 0 &&
    (!!fixedLevel || (ch.sharedSlots[effSlot - 1] ?? 0) > 0 || ch.pactSlots?.slotLevel === effSlot);

  // 超魔（只用於真正的法術，不含元素修行與吐息）
  const realSpell = !!spell && !spell.kiCost && !spell.tag;
  const canTwin = realSpell && ch.metamagic.includes('twinned') && TWINNABLE.has(spell!.id);
  const canHeighten =
    realSpell && ch.metamagic.includes('heightened') && (spell!.attack === 'save' || !!spell!.bonusSave);

  // 瞬發法術：附贈動作再施放一個「消耗動作」的法術（BG3 沒有 5e「附贈動作施法後只能再施戲法」的限制）
  // 主要法術要用動作施放，附贈動作才留給瞬發的那個
  const canQuicken = ch.metamagic.includes('quickened') && !!spell && spell.action === 'action';
  const quickOptions = useMemo(
    () => [...pickedDamage, ...otherDamage].filter((s) => s.action === 'action' && !s.kiCost && !s.tag),
    [pickedDamage, otherDamage],
  );
  const quickSpell = canQuicken ? quickOptions.find((s) => s.id === quickId) : undefined;
  const slotOptsFor = (s: SpellDef): number[] => {
    if (s.level === 0) return [];
    const fixed = ch.spellStats[s.id]?.fixedLevel;
    if (fixed) return [fixed];
    const owned = [1, 2, 3, 4, 5, 6].filter(
      (n) => n >= s.level && ((ch.sharedSlots[n - 1] ?? 0) > 0 || ch.pactSlots?.slotLevel === n),
    );
    return owned.length > 0 ? owned : [s.level];
  };
  const quickSlotOptions = quickSpell ? slotOptsFor(quickSpell) : [];
  const effQuickSlot = quickSlotOptions.includes(quickSlot) ? quickSlot : quickSlotOptions[0] ?? 0;

  const spellGear = useMemo(() => gearSpellEffects(wornItems, ch.mods), [wornItems, ch.mods]);
  const spellResult = useMemo(() => {
    if (!spell || ch.totalLevel === 0) return null;
    const statsOf = (s: SpellDef) => {
      const sc =
        ch.spellStats[s.id] ??
        ch.spellcasting.find((c) => s.classes.includes(c.listClassId)) ??
        spellcaster;
      return { dc: sc?.dc ?? 8 + ch.profBonus, atk: sc?.attackBonus ?? ch.profBonus };
    };
    const { dc, atk } = statsOf(spell);
    // 施法關鍵屬性調整值：職業施法者用其屬性；其他來源由 DC 反推（DC = 8 + 熟練 + 調整值 + 裝備加值）
    const castingModOf = (s: SpellDef) => {
      const sc = ch.spellcasting.find((c) => s.classes.includes(c.listClassId));
      return sc ? ch.mods[sc.ability] : statsOf(s).dc - 8 - ch.profBonus;
    };
    // 遊戲 AgonizingBlast：IsCharismaModifierPositive() 才加
    const agMod = agonizing ? Math.max(0, ch.mods.CHA) : 0;
    const wrathOn = useWrath && detect.destructiveWrath;
    const typeMod: DamageTypeMod | undefined =
      targetWet || wrathOn
        ? {
            // 濡溼（遊戲狀態 WET）：閃電、寒冷易傷，火焰抗性
            // 元素導師無視該元素的抗性（遊戲 IgnoreResistance(X,Resistant)）
            mult: (t) =>
              !targetWet ? 1
                : t === '閃電' || t === '寒冷' ? 2
                  : t === '火焰' && !ch.elementalAdept.includes('火焰') ? 0.5 : 1,
            maxDice: (t) => wrathOn && (t === '閃電' || t === '雷鳴'),
          }
        : undefined;
    const ea = ch.elementalAffinity;
    const gs = spellGear;
    const mightOn = useSpellmight && !!gs.spellmight;

    // 一個法術一次只能套用一種超魔：成雙／高強用在主要法術，瞬發的那個只有瞬發
    const one = (s: SpellDef, slot: number, acOrSave: number, isSave: boolean, main: boolean) => {
      const st = statsOf(s);
      const real = !s.kiCost && !s.tag;
      const isAttack = s.attack === 'melee' || s.attack === 'ranged';
      // 預兆施法（遊戲 PotentSpellcasting）：牧師戲法 + 感知；強效塑能：塑能系法術 + 智力
      const potent = detect.potentSpellcasting && real && s.level === 0 && s.classes.includes('cleric');
      const empowered = detect.empoweredEvocation && real && s.school === '塑能';
      const subFlat = (potent ? Math.max(0, ch.mods.WIS) : 0) + (empowered ? Math.max(0, ch.mods.INT) : 0);
      // 預兆戲法：豁免型戲法豁免成功仍受半傷
      const potentCantrip = detect.potentCantrip && real && s.level === 0 && s.attack === 'save' && !s.halfOnSave;
      return spellDpr({
        luck,
        spell: potentCantrip ? { ...s, halfOnSave: true } : s,
        slotLevel: s.level === 0 ? 0 : slot,
        characterLevel: ch.totalLevel,
        spellAttackBonus: st.atk - (mightOn && isAttack ? 5 : 0),
        // 威能長袍：戲法傷害 + 魅力；法威手套：法術攻擊 −5、+1d8
        flatBonus: (real && s.level === 0 ? gs.cantripFlat : 0) + subFlat,
        hitDice: mightOn && isAttack ? '1d8' : undefined,
        spellDC: st.dc,
        targetAC: isSave ? targetAC : acOrSave,
        targetSaveBonus: isSave ? acOrSave : saveBonus,
        adv,
        agonizingMod: agMod,
        critRange: ch.spellCritRange,
        diceOverride: ch.spellStats[s.id]?.dice,
        raysOverride: ch.spellStats[s.id]?.rays,
        extraDamage:
          ch.stormHeart && s.level > 0 && !s.kiCost && !s.tag &&
          /閃電|雷鳴/.test(s.damage?.type ?? '')
            ? { amount: ch.stormHeart, note: `風暴之心：6 公尺內敵人各受 ${ch.stormHeart} 傷害（此處計 1 名目標）` }
            : undefined,
        typeMod,
        // 元素親和（遊戲：IsSpell() 且傷害類型相符，戲法也算）
        typeBonus: ea && ea.bonus > 0 && !s.kiCost && !s.tag ? { type: ea.element, amount: ea.bonus } : undefined,
        saveDisadvantage: main && canHeighten && useHeightened,
        adeptTypes: ch.elementalAdept,
        targets: main && canTwin && useTwinned ? 2 : 1,
        castingMod: s.addCastingMod ? castingModOf(s) : undefined,
        weapon: s.weaponDamage && weaponResult && weapon
          ? (() => {
              const w = weaponResult.calc(targetAC);
              return { name: weapon.name, perAttack: w.perAttack, hitAvg: w.hitAvg ?? 0, pHit: w.pHit, ranged: !!weapon.ranged };
            })()
          : undefined,
      });
    };

    // 戰鬥魔法：以動作施放戲法後，附贈行動用目前的武器設定攻擊一次（瞬發法術也要附贈行動，兩者擇一）
    const warMagicOn =
      useWarMagic && detect.warMagic && !quickSpell && spell.level === 0 && spell.action === 'action' &&
      !spell.kiCost && !spell.tag && !!weaponResult;
    const calc = (acOrSave: number, isSave: boolean) => {
      const r0 = one(spell, effSlot, acOrSave, isSave, true);
      const r = r0 && warMagicOn
        ? (() => {
            const w = weaponResult!.calc(isSave ? targetAC : acOrSave).perAttack;
            return { ...r0, dpr: r0.dpr + w, note: [...r0.note, `戰鬥魔法：附贈行動武器攻擊 1 次，期望 +${w.toFixed(1)}`] };
          })()
        : r0;
      if (!r || !quickSpell) return r;
      const q = one(quickSpell, effQuickSlot, acOrSave, isSave, false);
      if (!q) return r;
      return {
        ...r,
        dpr: r.dpr + q.dpr,
        note: [
          ...r.note,
          `瞬發法術：附贈動作施放${quickSpell.name}${quickSpell.level > 0 ? `（${effQuickSlot} 環）` : ''}，期望 +${q.dpr.toFixed(1)}（${q.note.join('、') || '無其他調整'}）`,
        ],
      };
    };

    const isSave = spell.attack === 'save';
    return { dc, atk, isSave, calc, result: calc(isSave ? saveBonus : targetAC, isSave) };
  }, [luck, weapon, useWarMagic, weaponResult, detect, spellGear, useSpellmight, spell, effSlot, saveBonus, agonizing, adv, targetAC, ch, spellcaster, targetWet, useWrath, detect.destructiveWrath, canTwin, useTwinned, canHeighten, useHeightened, quickSpell, effQuickSlot]);

  /* ---------- 圖表資料 ---------- */
  const chartData = useMemo(() => {
    if (ch.totalLevel === 0) return [];
    const byAc = (calc: (ac: number) => { dpr: number }) =>
      Array.from({ length: 13 }, (_, i) => ({ x: 10 + i, dpr: Math.round(calc(10 + i).dpr * 10) / 10 }));
    if (effMode === 'weapon' && weaponResult) return byAc(weaponResult.calc);
    if (effMode === 'wild' && wildResult) return byAc(wildResult.calc);
    if (effMode === 'spell' && spellResult && spellResult.result) {
      if (spellResult.isSave) {
        return Array.from({ length: 11 }, (_, i) => ({
          x: i,
          dpr: Math.round((spellResult.calc(i, true)?.dpr ?? 0) * 10) / 10,
        }));
      }
      return Array.from({ length: 13 }, (_, i) => {
        const ac = 10 + i;
        return { x: ac, dpr: Math.round((spellResult.calc(ac, false)?.dpr ?? 0) * 10) / 10 };
      });
    }
    return [];
  }, [effMode, weaponResult, wildResult, spellResult, ch.totalLevel]);

  /* ---------- 比較：以目標 AC 為橫軸的曲線（豁免型法術為固定值）＋設定摘要 ---------- */
  const compareCurve = useMemo((): number[] | null => {
    if (effMode === 'weapon' && weaponResult) return COMPARE_AC.map((ac) => round1(weaponResult.calc(ac).dpr));
    if (effMode === 'wild' && wildResult) return COMPARE_AC.map((ac) => round1(wildResult.calc(ac).dpr));
    if (effMode === 'spell' && spellResult?.result) {
      if (spellResult.isSave) {
        const v = round1(spellResult.calc(saveBonus, true)?.dpr ?? 0);
        return COMPARE_AC.map(() => v);
      }
      return COMPARE_AC.map((ac) => round1(spellResult.calc(ac, false)?.dpr ?? 0));
    }
    return null;
  }, [effMode, weaponResult, wildResult, spellResult, saveBonus]);

  const compareDetail = (): string => {
    const parts: string[] = [];
    if (effMode === 'wild' && wildResult) {
      parts.push(`荒野形態：${wildResult.form.name}`, `攻擊 ${wildResult.atk.attacks} 次`);
      if (wildResult.atk.tavern) parts.push('酒館毆鬥者');
      if (wildResult.stats.elixirNote) parts.push(wildResult.stats.elixirNote);
    } else if (effMode === 'weapon' && weapon) {
      parts.push(`${weapon.name}${effBonus ? ` +${effBonus}` : ''}`);
      parts.push(...styleNames);
      if (bonusMode === -2) parts.push('長柄致命一擊！');
      else if (bonusMode === -3) parts.push('巨武器大師附贈攻擊');
      else if (bonusAttacks && !useOffhand) parts.push(bonusAttacks === 2 ? '疾風連擊' : bonusAttacks > 2 ? `附贈攻擊 ×${bonusAttacks}` : '附贈攻擊');
      if (weaponResult?.precCount) parts.push(`精準攻擊 ×${weaponResult.precCount}`);
      if (weaponResult?.wAct) parts.push(weaponResult.wAct.damage === 'half' ? `${weaponResult.wAct.name} ×${cleaveTargets}` : weaponResult.wAct.name);
      if (weaponResult?.bAct) parts.push(weaponResult.bAct.name);
      if (weaponResult?.brace !== undefined) parts.push('備戰');
      if (weaponResult?.prep) parts.push('準備');
      if (horde && detect.hordeBreaker) parts.push('滅族者');
      if (weaponResult?.boomOn) parts.push(booming === 'move' ? '轟鳴劍（目標移動）' : '轟鳴劍');
      if (tiger && detect.tigerAspect) parts.push('野獸面貌：老虎');
      if (weaponResult?.reactOn) parts.push(weaponResult.ripo ? '反擊' : '反應攻擊');
      if (weaponResult?.manifest) parts.push('具現');
      if (weaponResult && weaponResult.baseAttacks > detect.attacks && detect.attacks >= 2) parts.push('三次攻擊');
      if (useRage && detect.hasBarb) parts.push('狂暴');
      if (weaponResult?.offhand && offWeapon) parts.push(`副手${offWeapon.name}${offhandBonus ? ` +${offhandBonus}` : ''}`);
      if (weaponResult?.surge) parts.push('動作如潮');
      if (weaponResult?.dread) parts.push('懼怖伏兵');
      if (weaponResult?.assassin) parts.push('暗殺');
      if (weaponResult?.manCount) parts.push(`戰技 ×${weaponResult.manCount}`);
      if (weaponResult?.flour) parts.push('華舞');
      if (weaponResult?.arcShot) parts.push('奧術射擊');
      if (weaponResult?.curse) parts.push('咒劍詛咒');
      if (weaponResult?.colo) parts.push('巨像屠夫');
      if (weaponResult?.symb) parts.push('共生實體');
      if (weaponResult?.cleave) parts.push('元素戰刃');
      if (weaponResult && weaponResult.mainMult > 1) parts.push('謀殺靈光');
      if (detect.sneakDice && weaponResult?.sneakOk && !sneakOn) parts.push('不偷襲');
      if (weaponResult?.powerAttackOk) parts.push('−5/+10');
      if (weaponResult?.chaWeapon) parts.push('魅力武器');
      if (fangsActive) parts.push('火蛇利牙');
      if (buffActive && buffDef) parts.push(SPELL_MAP[buffDef.spellId]?.name ?? buffDef.spellId);
      if (smiteSpellActive && smiteSpellDef) parts.push(SPELL_MAP[smiteSpellDef.spellId]?.name ?? '');
      if (smiteActive) parts.push(`至聖斬 ${effSmiteSlot} 環`);
    } else if (spell) {
      parts.push(`${spell.name}${spell.level > 0 ? `（${effSlot} 環）` : ''}`);
      if (agonizing && spell.id === 'eldritch-blast') parts.push('苦痛魔爆');
      if (canTwin && useTwinned) parts.push('成雙法術');
      if (canHeighten && useHeightened) parts.push('高強法術');
      if (quickSpell) parts.push(`瞬發${quickSpell.name}${quickSpell.level > 0 ? ` ${effQuickSlot} 環` : ''}`);
      if (targetWet) parts.push('目標濡溼');
      if (useWrath && detect.destructiveWrath) parts.push('毀滅狂怒');
      if (spellResult?.isSave) parts.push(`目標豁免 +${saveBonus}`);
    }
    if (adv !== 'normal') parts.push(adv === 'adv' ? '優勢' : '劣勢');
    return parts.filter(Boolean).join('・');
  };

  const compareCount = useCompareStore((s) => s.entries.filter((e) => (e.kind ?? 'dpr') === 'dpr').length);
  const addCompare = useCompareStore((s) => s.add);
  const saveCompare = () => {
    if (!compareCurve) return;
    addCompare({
      name: compareName(ch, build),
      detail: compareDetail(),
      dpr: compareCurve,
      code: encodeBuild(build),
    });
  };

  if (ch.totalLevel === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="text-sm font-semibold text-zinc-100">傷害期望（DPR）</div>
        <p className="mt-2 text-sm text-zinc-600">先選擇職業與等級，這裡會即時計算每回合傷害期望。</p>
      </div>
    );
  }

  const active =
    effMode === 'weapon' ? weaponResult?.result : effMode === 'wild' ? wildResult?.result : spellResult?.result;
  const xLabel = effMode === 'spell' && spellResult?.isSave ? '目標豁免檢定加值' : '目標 AC';
  const refX = effMode === 'spell' && spellResult?.isSave ? saveBonus : targetAC;

  return (
    <>
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-zinc-100">傷害期望（DPR）</span>
        <div className="flex rounded-md bg-zinc-800 p-0.5">
          {((wildResult ? ['weapon', 'spell', 'wild'] : ['weapon', 'spell']) as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded px-2.5 py-1 text-xs ${effMode === m ? 'bg-amber-500/25 text-amber-200' : 'text-zinc-400'}`}
            >
              {m === 'weapon' ? '武器攻擊' : m === 'spell' ? '法術' : '荒野形態'}
            </button>
          ))}
        </div>
      </div>

      {/* 共用：目標與優勢 */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1 text-zinc-400">
          目標 AC
          <input
            type="number" min={8} max={30} value={targetAC}
            onChange={(e) => setTargetAC(Number(e.target.value))}
            className="w-14 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-zinc-200"
          />
        </label>
        <div className="flex rounded-md bg-zinc-800 p-0.5">
          {([['dis', '劣勢'], ['normal', '普通'], ['adv', '優勢']] as [AdvState, string][]).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setAdv(v)}
              className={`rounded px-2 py-1 ${adv === v ? 'bg-sky-500/25 text-sky-200' : 'text-zinc-400'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {effMode === 'weapon' && weaponResult && (
        <div className="space-y-2 text-xs">
          <div className="flex flex-wrap gap-2">
            <select value={effWeaponId} onChange={(e) => setWeaponId(e.target.value)} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
              {equipOpts.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.item.name}（{o.weapon.dice}{o.weapon.versatileDice ? `／雙手 ${o.weapon.versatileDice}` : ''}{o.item.weapon?.bonus ? ` +${o.item.weapon.bonus}` : ''}，{o.key === 'equipped' ? '主手' : '遠程'}）
                </option>
              ))}
              {shadowBlade && (
                <option value="shadow-blade">{shadowBlade.name}（{shadowBlade.dice} 心靈）</option>
              )}
              {WEAPONS.map((w) => (
                <option key={w.id} value={w.id}>{w.name}（{w.id === 'unarmed' ? detect.monkDie : w.dice}{w.versatileDice ? `／雙手 ${w.versatileDice}` : ''}）</option>
              ))}
            </select>
            {equipSel ? (
              <span className="self-center text-zinc-400">+{effBonus} 武器（物品固定）</span>
            ) : (
              <select value={weaponBonus} onChange={(e) => setWeaponBonus(Number(e.target.value))} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
                {[0, 1, 2, 3].map((n) => <option key={n} value={n}>+{n} 武器</option>)}
              </select>
            )}
            <span className="self-center text-zinc-400" title="在建構器「等級升級」的職業選擇設定；各風格依武器條件自動套用">
              {styleNames.length ? `戰鬥風格：${styleNames.join('、')}` : '無戰鬥風格'}
            </span>
            <select value={bonusMode < 0 ? bonusMode : bonusAttacks} onChange={(e) => setBonusAttacks(Number(e.target.value))} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
              <option value={0}>無附贈行動攻擊</option>
              <option value={1}>附贈行動攻擊 ×1</option>
              <option value={-1}>副手攻擊（雙持）</option>
              {detect.polearmMaster && <option value={-2}>長柄致命一擊！（長柄武器大師，1d4）</option>}
              {detect.hasGwm && <option value={-3}>巨武器大師：附贈攻擊（致命一擊後）</option>}
              {bonusAction && (
                <option value={-4}>
                  {bonusAction.name}（武器動作{bonusAction.damage === 'plain' ? '，1d4 鈍擊' : ''}）
                </option>
              )}
              <option value={2}>疾風連擊 ×2</option>
              {detect.fastHands && (
                <>
                  <option value={3}>快手：兩個附贈行動 ×3（如疾風連擊＋徒手）</option>
                  <option value={4}>快手：兩個附贈行動 ×4（如兩次疾風連擊）</option>
                </>
              )}
            </select>
          </div>
          {useOffhand && (
            <div className="space-y-1 rounded-md bg-zinc-800/50 px-2 py-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-zinc-400">副手</span>
                <select value={offWeapon?.id} onChange={(e) => setOffhandId(e.target.value)} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
                  {offhandOpts.map((w) => <option key={w.id} value={w.id}>{w.name}（{w.dice}）</option>)}
                </select>
                <select value={offhandBonus} onChange={(e) => setOffhandBonus(Number(e.target.value))} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
                  {[0, 1, 2, 3].map((n) => <option key={n} value={n}>+{n} 武器</option>)}
                </select>
              </div>
              {weaponResult.offhandProblem ? (
                <div className="text-red-300">{weaponResult.offhandProblem}副手攻擊不計入。</div>
              ) : (
                <div className="text-zinc-500">
                  副手攻擊用附贈行動；{hasStyle('twf') ? '雙武器戰鬥：傷害加屬性調整值' : '沒有雙武器戰鬥風格時傷害不加屬性調整值'}
                  {!detect.dualWielder && '；沒有雙持客專長只能雙持輕型武器'}
                </div>
              )}
            </div>
          )}
          {canBoom && !weapon?.ranged && weaponId !== 'unarmed' && (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-zinc-800/50 px-2 py-1.5">
              <span className="text-zinc-400">轟鳴劍</span>
              <select value={booming} onChange={(e) => setBooming(e.target.value as 'off' | 'hit' | 'move')}
                className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
                <option value="off">不用（一般攻擊）</option>
                <option value="hit">1 次攻擊改用轟鳴劍{ch.totalLevel >= 5 ? `（命中 +${ch.totalLevel >= 11 ? '2d8' : '1d8'} 雷鳴）` : '（5 級前只有武器傷害）'}</option>
                <option value="move">轟鳴劍，且目標之後移動（再 +{ch.totalLevel >= 11 ? '3d8' : ch.totalLevel >= 5 ? '2d8' : '1d8'} 雷鳴）</option>
              </select>
              <span className="text-zinc-500">戲法，武器攻擊擲骰；可配合額外攻擊，每個動作一次</span>
              {booming !== 'off' && weaponResult && !weaponResult.boomOn && (
                <span className="text-red-300">{!proficient ? '未擅長這把武器，不能施放' : '武器動作已用掉攻擊動作'}</span>
              )}
            </div>
          )}
          {weaponActs.length > 0 && (
            <div className="space-y-1 rounded-md bg-zinc-800/50 px-2 py-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-zinc-400">武器動作</span>
                <select
                  value={mainAction ? actionId : ''}
                  onChange={(e) => setActionId(e.target.value)}
                  disabled={!proficient}
                  className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200 disabled:opacity-40"
                >
                  <option value="">不用（一般攻擊）</option>
                  {weaponActs.filter((a) => a.cost === 'action').map((a) => (
                    <option key={a.id} value={a.id}>{a.name}（取代攻擊動作）</option>
                  ))}
                </select>
                {mainAction?.damage === 'half' && (
                  <select value={cleaveTargets} onChange={(e) => setCleaveTargets(Number(e.target.value))}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
                    {[1, 2, 3].map((n) => <option key={n} value={n}>{n} 個目標</option>)}
                  </select>
                )}
                {braceAct && (
                  <Toggle checked={braceOn} onChange={setBraceOn} disabled={!proficient}
                    label={`${braceAct.name}（犧牲 6 公尺移動：本回合傷害骰擲兩次取高）`} />
                )}
                {prepareAct && (
                  <Toggle checked={prepareOn} onChange={setPrepareOn} disabled={!proficient}
                    label={`${prepareAct.name}（犧牲 6 公尺移動：本回合近戰攻擊 +${Math.max(1, ch.mods.STR)}）`} />
                )}
              </div>
              <div className="text-zinc-500">
                {!proficient
                  ? <span className="text-red-300">未擅長這把武器：命中不加擅長加值，也不能用武器動作。</span>
                  : <>
                      武器動作每短休各一次；取代攻擊動作的那種沒有額外攻擊，只打一下。
                      {mainAction && <>{mainAction.name}：{mainAction.damage === 'improvised' ? '1d4 + 力量或敏捷' : mainAction.damage === 'plain' ? '1d4 鈍擊' : mainAction.damage === 'half' ? '武器傷害減半（附加骰不計）' : '武器傷害'}；{mainAction.rider}</>}
                      {bonusMode === -4 && bonusAction?.rider && <>；{bonusAction.name}：{bonusAction.rider}</>}
                    </>}
              </div>
            </div>
          )}
          <ClassFeatureBox
            detect={detect}
            r={weaponResult}
            weapon={weapon!}
            unarmed={weaponId === 'unarmed'}
            rage={useRage}
            adv={adv}
            profBonus={ch.profBonus}
            cha={ch.mods.CHA}
            s={{ sneakOn, assassinate, manoeuvres, actionSurge, flourish, hexCurse, colossus, symbiotic, cleaver, dreadAmbush, arcaneShot, murderAura, precision, riposte, horde, tiger }}
            set={{ setSneakOn, setAssassinate, setManoeuvres, setActionSurge, setFlourish, setHexCurse, setColossus, setSymbiotic, setCleaver, setDreadAmbush, setArcaneShot, setMurderAura, setPrecision, setRiposte, setHorde, setTiger }}
            reactionOn={reaction}
          />
          <div className="flex flex-wrap gap-3">
            {detect.hasBarb && (
              <Toggle checked={useRage} onChange={setUseRage} label={`狂暴 +${detect.rageBonus}`} />
            )}
            <Toggle
              checked={reaction}
              onChange={setReaction}
              label={`每輪一次反應攻擊（藉機攻擊、哨兵${detect.giantKiller ? '、巨人殺手' : ''}等，假設每輪都觸發）`}
              disabled={!!weapon?.ranged || (smiteActive && smiteMode !== 'every')}
            />
            {hasFangs && (
              <Toggle
                checked={useFangs}
                onChange={setUseFangs}
                label="火蛇利牙（1 氣）"
                disabled={weaponId !== 'unarmed'}
              />
            )}
            {(detect.hasGwm || detect.hasSharpshooter) && (
              <Toggle
                checked={usePowerAttack}
                onChange={setUsePowerAttack}
                label={weapon?.ranged ? '神射手 −5/+10' : '巨武器大師 −5/+10'}
                disabled={!(weapon?.ranged ? detect.hasSharpshooter : detect.hasGwm && weapon?.heavy)}
              />
            )}
            {detect.chaWeapon && (
              <Toggle
                checked={useChaWeapon}
                onChange={setUseChaWeapon}
                label={`${detect.hexblade ? '詛咒武器' : '魔契武器'}：以魅力攻擊（${fmtMod(ch.mods.CHA)}）`}
              />
            )}
            {detect.pactExtraAttack && detect.attacks >= 2 && (
              <Toggle
                checked={honourMode}
                onChange={setHonourMode}
                label="榮譽模式（加深魔契不與額外攻擊疊加）"
                disabled={!weaponResult.chaWeapon}
              />
            )}
            {detect.manifestation && (
              <Toggle
                checked={useManifest}
                onChange={setUseManifest}
                label={`具現（徒手 +1d4${fmtMod(ch.mods.WIS)}）`}
                disabled={weaponId !== 'unarmed'}
              />
            )}
          </div>
          {weaponResult.power && (
            <PowerAttackHint
              gain={weaponResult.power.gain}
              breakEven={weaponResult.power.breakEven}
              targetAC={targetAC}
              on={weaponResult.powerAttackOk}
            />
          )}
          <div className="space-y-1.5 rounded-md bg-sky-500/5 px-2 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sky-300/90">法術增益</span>
              <select
                value={buffId}
                onChange={(e) => setBuffId(e.target.value)}
                className="max-w-52 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
              >
                <option value="">無專注增益</option>
                <BuffOptions ids={CONCENTRATION_BUFFS.map((b) => b.spellId)} known={knownSpell} />
              </select>
              {buffDef?.scales && (
                <select
                  value={effBuffSlot}
                  onChange={(e) => setBuffSlot(Number(e.target.value))}
                  className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                >
                  {buffLevels.map((n) => <option key={n} value={n}>{n} 環</option>)}
                </select>
              )}
              <select
                value={smiteSpellId}
                onChange={(e) => setSmiteSpellId(e.target.value)}
                className="max-w-52 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
              >
                <option value="">無重擊法術</option>
                <BuffOptions ids={SMITE_SPELLS.map((s) => s.spellId)} known={knownSpell} />
              </select>
              {smiteSpellDef?.upcast && (
                <select
                  value={effSmiteSpellSlot}
                  onChange={(e) => setSmiteSpellSlot(Number(e.target.value))}
                  className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                >
                  {smiteSpellLevels.map((n) => <option key={n} value={n}>{n} 環</option>)}
                </select>
              )}
            </div>
            {buffDef && (
              <div className="text-zinc-500">
                {SPELL_MAP[buffDef.spellId]?.name}：
                {[
                  buffDef.dice && `每次命中 +${buffDef.dice}`,
                  buffDef.attack && `命中 +${buffDef.attack(effBuffSlot)}`,
                  buffDef.damage && `傷害 +${buffDef.damage(effBuffSlot)}`,
                ].filter(Boolean).join('、')}
                {buffDef.note && `（${buffDef.note}）`}
                {!buffActive && <span className="text-red-300">；徒手攻擊不適用</span>}
              </div>
            )}
            {smiteSpellDef && (
              <div className={smiteSpellProblem ? 'text-red-300' : 'text-zinc-500'}>
                {smiteSpellProblem || (
                  <>
                    {SPELL_MAP[smiteSpellDef.spellId]?.name}：攻擊動作中 1 次改用重擊，命中 +{weaponResult.spellSmite}
                    （取代一次攻擊，耗法術位；沒命中不加傷害），貢獻 <b className="text-zinc-300">{fmt1(weaponResult.result.smiteSpellDpr ?? 0)}</b>
                    {smiteSpellDef.note && `；${smiteSpellDef.note}`}
                  </>
                )}
              </div>
            )}
          </div>
          {detect.canSmite && (
            <div className="space-y-1.5 rounded-md bg-amber-500/5 px-2 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-amber-300/90">至聖斬</span>
                <select
                  value={smiteMode}
                  onChange={(e) => setSmiteMode(e.target.value as SmiteMode | 'none')}
                  className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                >
                  <option value="none">不使用</option>
                  <option value="first">每回合一次（反應，首次命中）</option>
                  <option value="crit">只在致命一擊時（反應）</option>
                  <option value="every">每次命中都斬（攻擊時施放）</option>
                </select>
                {smiteMode !== 'none' && ownedSlotLevels.length > 0 && (
                  <select
                    value={effSmiteSlot}
                    onChange={(e) => setSmiteSlot(Number(e.target.value))}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                  >
                    {ownedSlotLevels.map((n) => (
                      <option key={n} value={n}>
                        {n} 環（{smiteDice(n, false)}）
                      </option>
                    ))}
                  </select>
                )}
                {smiteMode !== 'none' && (
                  <Toggle checked={smiteVsUndead} onChange={setSmiteVsUndead} label="目標為不死／魔族 +1d8" />
                )}
              </div>
              {smiteMode !== 'none' && !smiteWeaponOk && (
                <div className="text-red-300">至聖斬只能用在近戰武器攻擊。</div>
              )}
              {smiteActive && weaponResult.result.smiteSlots !== undefined && (
                <div className="text-zinc-500">
                  至聖斬貢獻 <b className="text-zinc-300">{fmt1(weaponResult.result.smiteDpr ?? 0)}</b>・
                  每回合預期消耗 <b className="text-zinc-300">{fmt1(weaponResult.result.smiteSlots)}</b> 個 {effSmiteSlot} 環法術位
                  （你有 {slotCount(effSmiteSlot!)} 個）
                </div>
              )}
              {smiteMode !== 'none' && (
                <div className="text-[11px] text-zinc-600">
                  {smiteMode === 'first' && '反應每回合只有一次；首次命中若為致命一擊則改用致命一擊版（骰數加倍）。'}
                  {smiteMode === 'crit' && '只在擲出致命一擊時以反應觸發，骰數加倍，最省法術位。'}
                  {smiteMode === 'every' && '每次命中都消耗一個法術位，傷害最高但法術位很快用完。'}
                  {' '}最高 5d8（4 環以上不再增加）。
                </div>
              )}
            </div>
          )}
          <div className="text-zinc-500">
            命中加值 <b className="text-zinc-300">+{weaponResult.atkBonus}</b>・
            攻擊次數 <b className="text-zinc-300">{weaponResult.attacks + weaponResult.effBonusAttacks}</b>
            {weaponResult.offhand && !weaponResult.polearm && <>（含副手）</>}
            {weaponResult.polearm && <>（含長柄致命一擊！）</>}
            {weaponResult.wAct && <>（{weaponResult.wAct.name}取代一次攻擊動作{weaponResult.wAct.damage === 'half' ? `，${cleaveTargets} 個目標` : ''}）</>}
            {weaponResult.bAct && <>（含{weaponResult.bAct.name}）</>}
            {weaponResult.boomOn && <>（其中 1 次是轟鳴劍）</>}
            ・傷害骰 <b className="text-zinc-300">{weaponResult.dice}</b>
            {weaponResult.martialDie && <>（武僧武器：武藝骰高於武器骰）</>}
            {weaponResult.versatileTwo && !weaponResult.martialDie && <>（兩用武器雙手持用：副手沒有武器也沒有盾牌）</>}
            {weaponResult.duelOk && <>・對決 +2</>}
            {weaponResult.gwfOk && <>・巨武器戰鬥重擲 1、2</>}
            {weaponResult.brace !== undefined && <>・備戰</>}
            {weaponResult.prep && <>・準備 +{weaponResult.prepFlat}</>}
            {!proficient && <span className="text-red-300">・未擅長，命中不加擅長加值</span>}
            {weaponResult.reactOn && <>・另有反應攻擊 1 次{weaponResult.ripo ? `（反擊 +${detect.supDie}）` : ''}</>}
            {weaponResult.gwmBonus && <>・致命一擊後附贈攻擊（擊殺觸發未計入）</>}
            {bonusMode === -2 && !weaponResult.polearmOk && <span className="text-red-300">・長柄致命一擊！需要觸及武器、長棍或短矛</span>}
            {bonusMode === -3 && !weaponResult.gwmBonus && <span className="text-red-300">・巨武器大師附贈攻擊需要近戰武器</span>}
            {weaponResult.baseAttacks > detect.attacks && (
              <>（加深魔契{detect.attacks >= 2 ? '與額外攻擊疊加' : ''}）</>
            )}
            {weaponResult.surge && <>（動作如潮）</>}
            {weaponResult.dread && <>（懼怖伏兵 +1）</>}
            {weaponResult.savage && <>・兇蠻打手（傷害骰擲兩次取高）</>}
            {weaponResult.tavern && <>・酒館毆鬥者（命中與傷害 {fmtMod(ch.mods.STR)}）</>}
            {weaponResult.lifedrinker && <>・飲命者（每次命中 +{Math.max(0, ch.mods.CHA)} 黯蝕）</>}
            {fangsActive && (
              <>（火蛇利牙取代攻擊動作：主攻擊 +1d10 火焰，附贈行動攻擊各 +1d4 火焰）</>
            )}
            {detect.sneakDice && (!weaponResult.sneakOk
              ? <>・偷襲不計（需靈巧或遠程武器）</>
              : !sneakOn ? <>・偷襲不計（條件不成立）</>
                : adv === 'dis' && !weaponResult.assassin ? <>・偷襲不計（劣勢）</>
                  : <>・偷襲 <b className="text-zinc-300">{detect.sneakDice}</b></>)}
            {weaponResult.critRange < 20 && <>・致命一擊 <b className="text-zinc-300">{weaponResult.critRange}-20</b></>}
          </div>
          {(weaponResult.gearFx.applied.length > 0 || weaponResult.gearFx.conditional.length > 0) && (
            <div className="space-y-1 rounded-md bg-emerald-500/5 px-2 py-1.5">
              {weaponResult.gearFx.applied.length > 0 && (
                <div className="text-zinc-500">
                  <span className="text-emerald-300/90">裝備</span>　{weaponResult.gearFx.applied.join('；')}
                </div>
              )}
              {weaponResult.gearFx.conditional.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {weaponResult.gearFx.conditional.map((c) => (
                    <Toggle key={c.key} checked={c.on} onChange={(v) => setCondOn((o) => ({ ...o, [c.key]: v }))} label={c.label} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {effMode === 'spell' && spellResult && (
        <div className="space-y-2 text-xs">
          <div className="flex flex-wrap gap-2">
            <select value={spell?.id} onChange={(e) => { setSpellId(e.target.value); setSlotLevel(SPELL_MAP[e.target.value]?.level ?? 0); }} className="max-w-56 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
              {pickedDamage.length > 0 && (
                <optgroup label="已選／常備法術">
                  {pickedDamage.map((s) => <SpellOption key={s.id} s={s} />)}
                </optgroup>
              )}
              {otherDamage.length > 0 && (
                <optgroup label={pickedDamage.length > 0 ? '其他可用法術' : '可用法術'}>
                  {otherDamage.map((s) => <SpellOption key={s.id} s={s} />)}
                </optgroup>
              )}
            </select>
            {spell?.kiCost && (
              <span className="self-center text-zinc-400">消耗 {spell.kiCost} 點氣</span>
            )}
            {spell?.tag && <span className="self-center text-zinc-400">{spell.tag}・每短休一次</span>}
            {spell && spell.level > 0 && !spell.kiCost && !spell.tag && (
              <select value={effSlot} onChange={(e) => setSlotLevel(Number(e.target.value))} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200">
                {slotOptions.map((n) => (
                  <option key={n} value={n}>
                    以 {n} 環施放{fixedLevel ? '（固定環數，不耗法術位）' : ''}
                  </option>
                ))}
              </select>
            )}
            {spellResult.isSave && (
              <label className="flex items-center gap-1 text-zinc-400">
                目標豁免檢定加值
                <input
                  type="number" min={-2} max={12} value={saveBonus}
                  onChange={(e) => setSaveBonus(Number(e.target.value))}
                  className="w-14 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-zinc-200"
                />
              </label>
            )}
          </div>
          {spell && spell.level > 0 && !hasSlotForSpell && (
            <div className="rounded bg-red-500/10 px-2 py-1 text-red-300">目前沒有 {spell.level} 環以上的法術位可施放此法術。</div>
          )}
          <div className="flex flex-wrap gap-3">
            {spell?.id === 'eldritch-blast' && detect.hasWarlock && (
              <span className="self-center text-zinc-400">
                {agonizing
                  ? `苦痛魔爆：每道 +${Math.max(0, ch.mods.CHA)}`
                  : '苦痛魔爆未選（在法術選擇區的魔能祈喚選取後自動計入）'}
              </span>
            )}
            {canTwin && (
              <Toggle checked={useTwinned} onChange={setUseTwinned} label={`成雙法術（第二個目標，${spell && spell.level > 0 ? effSlot : 1} 術法點）`} />
            )}
            {canHeighten && (
              <Toggle checked={useHeightened} onChange={setUseHeightened} label="高強法術（豁免檢定劣勢，3 術法點）" />
            )}
            <Toggle checked={targetWet} onChange={setTargetWet} label="目標濡溼（閃電、寒冷 ×2，火焰 ×½）" />
            {spellGear.spellmight && (
              <Toggle
                checked={useSpellmight}
                onChange={setUseSpellmight}
                label={`${spellGear.spellmight}：法術攻擊 −5、傷害 +1d8`}
                disabled={!(spell?.attack === 'melee' || spell?.attack === 'ranged')}
              />
            )}
            {spellGear.cantripFlat !== 0 && spell?.level === 0 && (
              <span className="self-center text-zinc-400">
                {spellGear.cantripSource}：戲法傷害 {fmtMod(spellGear.cantripFlat)}
              </span>
            )}
            {spell && detect.potentSpellcasting && spell.level === 0 && spell.classes.includes('cleric') && (
              <span className="self-center text-zinc-400">預兆施法：牧師戲法傷害 {fmtMod(Math.max(0, ch.mods.WIS))}</span>
            )}
            {spell && detect.empoweredEvocation && spell.school === '塑能' && (
              <span className="self-center text-zinc-400">強效塑能：塑能系法術傷害 {fmtMod(Math.max(0, ch.mods.INT))}</span>
            )}
            {spell && detect.potentCantrip && spell.level === 0 && spell.attack === 'save' && (
              <span className="self-center text-zinc-400">預兆戲法：豁免成功仍受半傷</span>
            )}
            {detect.warMagic && (
              <Toggle
                checked={useWarMagic}
                onChange={setUseWarMagic}
                label="戰鬥魔法（戲法後附贈行動武器攻擊，用武器頁的設定）"
                disabled={!(spell?.level === 0 && spell.action === 'action') || !!quickSpell}
              />
            )}
            {spell && ch.elementalAdept.includes(spell.damage?.type.split('＋')[0] ?? '') && (
              <span className="self-center text-zinc-400">元素導師：{spell.damage?.type.split('＋')[0]}傷害骰最低算 2</span>
            )}
            {detect.destructiveWrath && (
              <Toggle checked={useWrath} onChange={setUseWrath} label="毀滅狂怒（閃電、雷鳴傷害骰取最大值）" />
            )}
          </div>
          {ch.metamagic.includes('quickened') && (
            <div className="flex flex-wrap items-center gap-2 text-zinc-400">
              {canQuicken ? (
                <>
                  瞬發法術（3 術法點）：附贈動作再施放
                  <select
                    value={quickSpell?.id ?? ''}
                    onChange={(e) => { setQuickId(e.target.value); setQuickSlot(SPELL_MAP[e.target.value]?.level ?? 0); }}
                    className="max-w-56 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                  >
                    <option value="">不使用</option>
                    {quickOptions.map((s) => <SpellOption key={s.id} s={s} />)}
                  </select>
                  {quickSpell && quickSpell.level > 0 && (
                    <select
                      value={effQuickSlot}
                      onChange={(e) => setQuickSlot(Number(e.target.value))}
                      className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                    >
                      {quickSlotOptions.map((n) => <option key={n} value={n}>以 {n} 環施放</option>)}
                    </select>
                  )}
                </>
              ) : (
                <span>瞬發法術：主要法術需以動作施放，附贈動作才能留給瞬發的法術。</span>
              )}
            </div>
          )}
          <div className="text-zinc-500">
            {spellResult.isSave
              ? <>豁免檢定 DC <b className="text-zinc-300">{spellResult.dc}</b></>
              : <>
                  法術攻擊 <b className="text-zinc-300">+{spellResult.atk}</b>
                  {ch.spellCritRange < 20 && (
                    <>・致命一擊 <b className="text-zinc-300">{ch.spellCritRange}-20</b>（法術狙擊）</>
                  )}
                </>}
            {spellResult.result?.note.map((n, i) => <span key={i}>・{n}</span>)}
          </div>
        </div>
      )}

      {effMode === 'wild' && wildResult && (
        <WildShapeSection r={wildResult} forms={wildForms} onForm={setWildFormId} styles={styleSet} />
      )}

      {/* 結果 */}
      {active && (
        <div className="mt-3 rounded-lg bg-zinc-800/70 px-3 py-2">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-zinc-400">每回合期望傷害</span>
            <span className="text-2xl font-bold text-amber-300">{fmt1(active.dpr)}</span>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-zinc-500">
            <button
              onClick={saveCompare}
              disabled={!compareCurve || compareCount >= MAX_COMPARE}
              title={compareCount >= MAX_COMPARE ? `最多比較 ${MAX_COMPARE} 組，先刪除一組` : '把目前的 Build 與 DPR 設定存成一條曲線'}
              className="rounded bg-zinc-700/60 px-2 py-0.5 text-zinc-300 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ＋ 加入比較（{compareCount}/{MAX_COMPARE}）
            </button>
            <span>
              {effMode === 'spell' && spellResult?.isSave
                ? `豁免檢定失敗率 ${Math.round(active.pHit * 100)}%`
                : `命中率 ${Math.round(active.pHit * 100)}%・致命一擊率 ${Math.round(active.pCrit * 100)}%`}
            </span>
          </div>
        </div>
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
                formatter={(v) => [`${v}`, 'DPR']}
                labelFormatter={(l) => `${xLabel} ${l}`}
              />
              <ReferenceLine x={refX} stroke="#f59e0b" strokeDasharray="4 2" />
              <Line type="monotone" dataKey="dpr" stroke="#fbbf24" strokeWidth={2} dot={{ r: 2, fill: '#fbbf24' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="mt-2 text-[11px] leading-4 text-zinc-600">
        簡化模型：以期望值計算；偷襲、至聖斬、戰技等以每回合可用次數近似；需要條件觸發的效果（反應攻擊、擊殺觸發等）以開關假設，未必每輪都能觸發。
      </p>
    </div>
    <ComparePanel current={compareCurve} />
    </>
  );
}

/** 巨武器大師／神射手 −5/+10 是否划算 */
function PowerAttackHint({ gain, breakEven, targetAC, on }: {
  gain: number; breakEven: number | null; targetAC: number; on: boolean;
}) {
  const worth = gain > 0.05;
  const even = Math.abs(gain) <= 0.05;
  const verdict = even ? '差不多' : worth ? '划算' : '不划算';
  const advice = even
    ? ''
    : worth === on
      ? '（目前設定正確）'
      : worth ? '，建議開啟' : '，建議關閉';
  return (
    <div className={`rounded-md px-2 py-1.5 ${worth ? 'bg-emerald-500/10' : even ? 'bg-zinc-800/60' : 'bg-red-500/10'}`}>
      <span className="text-zinc-300">
        −5/+10 對 AC {targetAC}：
        <b className={worth ? 'text-emerald-300' : even ? 'text-zinc-200' : 'text-red-300'}>
          {verdict}（{gain >= 0 ? '+' : ''}{fmt1(gain)} DPR）
        </b>
        {advice}
      </span>
      <span className="ml-1 text-zinc-500">
        {breakEven === null
          ? '・任何 AC 都不划算'
          : breakEven >= 30
            ? '・任何 AC 都划算'
            : `・目標 AC ${breakEven} 以下划算`}
      </span>
    </div>
  );
}

/** 已習得的法術排前面，其餘列為「未習得（例如隊友施放）」 */
function BuffOptions({ ids, known }: { ids: string[]; known: (id: string) => boolean }) {
  const label = (id: string) => {
    const s = SPELL_MAP[id];
    return s ? `${s.level} 環・${s.name}` : id;
  };
  const mine = ids.filter(known);
  const others = ids.filter((id) => !known(id));
  return (
    <>
      {mine.length > 0 && (
        <optgroup label="已習得">
          {mine.map((id) => <option key={id} value={id}>{label(id)}</option>)}
        </optgroup>
      )}
      {others.length > 0 && (
        <optgroup label="未習得（例如隊友施放）">
          {others.map((id) => <option key={id} value={id}>{label(id)}</option>)}
        </optgroup>
      )}
    </>
  );
}

function SpellOption({ s }: { s: SpellDef }) {
  return (
    <option value={s.id}>
      {s.kiCost ? `${s.kiCost}氣` : s.tag ?? (s.level === 0 ? '戲法' : `${s.level}環`)}・{s.name}（{s.damage?.dice} {s.damage?.type}）
    </option>
  );
}

function Toggle({ checked, onChange, label, disabled }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean;
}) {
  return (
    <label className={`flex items-center gap-1.5 ${disabled ? 'opacity-40' : 'cursor-pointer'} text-zinc-300`}>
      <input
        type="checkbox" checked={checked} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-amber-500"
      />
      {label}
    </label>
  );
}

function WildShapeSection({ r, forms, onForm, styles }: {
  r: { form: WildShapeForm; stats: FormStats; atk: FormAttack; savage: boolean };
  forms: WildShapeForm[];
  onForm: (id: string) => void;
  styles: Set<string>;
}) {
  const { form, stats, atk } = r;
  const a = form.attack;
  const sel = 'rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200';
  const dmg = [
    [a.dice, atk.scalingDie].filter(Boolean).join('+'),
    a.flat ? String(a.flat) : '',
  ].filter(Boolean).join('+');
  const flat = atk.abilityMod + (a.weapon?.bonus ?? 0);
  const formStyle = !atk.isWeapon ? undefined : form.id === 'myrmidon-water' ? (styles.has('gwf') ? '巨武器戰鬥（重擲 1、2）' : undefined) : styles.has('duelling') ? '對決（+2 傷害）' : undefined;
  return (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap gap-2">
        <select value={form.id} onChange={(e) => onForm(e.target.value)} className={sel}>
          {forms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}（德魯伊 {f.level} 級{f.moon ? '・月亮結社' : ''}{f.charges ? `・耗 ${f.charges} 次` : ''}）
            </option>
          ))}
        </select>
        {atk.isWeapon && (
          <span className="self-center text-zinc-400">{formStyle ? `戰鬥風格：${formStyle}` : '無適用的戰鬥風格'}</span>
        )}
      </div>
      <div className="grid grid-cols-5 gap-1 text-center">
        {([
          ['AC', stats.ac],
          ['生命值', stats.hp],
          ['力量', stats.scores.STR],
          ['敏捷', stats.scores.DEX],
          ['體質', stats.scores.CON],
        ] as [string, number][]).map(([k, v]) => (
          <div key={k} className="rounded bg-zinc-800/60 py-1">
            <div className="text-[10px] text-zinc-500">{k}</div>
            <div className="text-sm font-semibold text-zinc-200">{v}</div>
          </div>
        ))}
      </div>
      <div className="text-zinc-400">
        {a.name}：<b className="text-zinc-200">{dmg}{flat !== 0 && fmtMod(flat)}</b> {a.type}
        {a.extra?.map((e, i) => <span key={i}>＋{e.dice} {e.type}</span>)}
        {a.note && <span className="text-zinc-500">（{a.note}）</span>}
      </div>
      <div className="text-zinc-500">
        命中加值 <b className="text-zinc-300">+{atk.attackBonus}</b>・
        攻擊次數 <b className="text-zinc-300">{atk.attacks}</b>{atk.attacksNote && `（${atk.attacksNote}）`}
        {atk.tavern && (
          <>・酒館毆鬥者（命中 {fmtMod(stats.mods.STR)}，{atk.tavernSegments > 1 ? `${atk.tavernSegments} 段傷害各` : '傷害'} {fmtMod(stats.mods.STR)}）</>
        )}
        {r.savage && <>・兇蠻打手</>}
        {form.charges && <>・每次變身消耗 {form.charges} 次荒野形態</>}
      </div>
      {(form.note || stats.elixirNote) && (
        <div className="text-zinc-500">{[form.note, stats.elixirNote && `${stats.elixirNote}（靈藥在形態中仍有效）`].filter(Boolean).join('；')}</div>
      )}
      {WILD_SHAPE_SPECIALS[form.id] && (
        <div className="rounded-md bg-zinc-800/50 px-2 py-1.5 text-zinc-500">
          <div className="text-zinc-400">特殊動作（有冷卻或條件，未計入每回合 DPR）</div>
          <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
            {WILD_SHAPE_SPECIALS[form.id].map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      )}
      <div className="text-[11px] leading-4 text-zinc-600">
        形態取代力量、敏捷、體質，裝備的效果不生效（靈藥除外），以形態的生命值另計一條血。
        只計算可重複使用的主要攻擊；上方的特殊動作未計入。
        月亮結社 6 級的原初打擊讓形態攻擊視為魔法，只影響對方的抗性。
      </div>
    </div>
  );
}

type FeatureState = {
  sneakOn: boolean; assassinate: boolean; manoeuvres: number; actionSurge: boolean; flourish: boolean;
  hexCurse: boolean; colossus: boolean; symbiotic: boolean; cleaver: boolean; dreadAmbush: boolean;
  arcaneShot: boolean; murderAura: boolean; precision: number; riposte: boolean; horde: boolean; tiger: boolean;
};
type Setters = {
  setSneakOn: (v: boolean) => void; setAssassinate: (v: boolean) => void; setManoeuvres: (v: number) => void;
  setActionSurge: (v: boolean) => void; setFlourish: (v: boolean) => void; setHexCurse: (v: boolean) => void;
  setColossus: (v: boolean) => void; setSymbiotic: (v: boolean) => void; setCleaver: (v: boolean) => void;
  setDreadAmbush: (v: boolean) => void; setArcaneShot: (v: boolean) => void; setMurderAura: (v: boolean) => void;
  setPrecision: (v: number) => void; setRiposte: (v: boolean) => void;
  setHorde: (v: boolean) => void; setTiger: (v: boolean) => void;
};

/** 職業與子職業特性：開關與自動計入的說明 */
function ClassFeatureBox({ detect: d, r, weapon, unarmed, rage, adv, profBonus, cha, s, set, reactionOn }: {
  detect: {
    sneakDice: string; assassin: boolean; supDie: string; supCount: number; actionSurge: boolean; flourishDie: string;
    hexbladeCurse: boolean; colossusOk: boolean; symbioticOk: boolean; cleaverOk: boolean; dreadAmbusher: boolean;
    arcaneShotOk: boolean; bhaalistArmour: boolean; swarmDice: string; divineStrike: boolean; auraOfHate: boolean;
    stalkersFlurry: boolean; battleMaster: boolean; precisionOk: boolean; riposteOk: boolean;
    hordeBreaker: boolean; tigerAspect: boolean; swarmKind: string;
  };
  r: { attacks: number; sneakOk: boolean };
  weapon: WeaponDef;
  unarmed: boolean;
  rage: boolean;
  adv: AdvState;
  profBonus: number;
  cha: number;
  s: FeatureState;
  set: Setters;
  reactionOn: boolean;
}) {
  const toggles: JSX.Element[] = [];
  if (d.sneakDice && r.sneakOk) {
    toggles.push(<Toggle key="sneak" checked={s.sneakOn} onChange={set.setSneakOn}
      label={`偷襲 ${d.sneakDice}（有優勢或盟友在目標旁${adv === 'dis' ? '；劣勢時不能用' : ''}）`} />);
  }
  if (d.assassin) {
    toggles.push(<Toggle key="assassin" checked={s.assassinate} onChange={set.setAssassinate}
      label="暗殺：目標受驚（命中必為致命一擊，攻擊具優勢）" />);
  }
  if (d.actionSurge) {
    toggles.push(<Toggle key="surge" checked={s.actionSurge} onChange={set.setActionSurge}
      label="動作如潮（多一個動作，攻擊次數加倍；每短休一次）" />);
  }
  if (d.dreadAmbusher) {
    toggles.push(<Toggle key="dread" checked={s.dreadAmbush} onChange={set.setDreadAmbush}
      label="懼怖伏兵（戰鬥第一回合：多攻擊一次，該次 +1d8）" />);
  }
  if (d.flourishDie) {
    toggles.push(<Toggle key="flourish" checked={s.flourish} onChange={set.setFlourish} disabled={unarmed}
      label={`華舞（每回合一次，命中 +${d.flourishDie} 詩人激勵骰）`} />);
  }
  if (d.arcaneShotOk) {
    toggles.push(<Toggle key="arcane" checked={s.arcaneShot} onChange={set.setArcaneShot} disabled={!weapon.ranged}
      label="奧術射擊（每回合一次，命中 +2d6；遠程）" />);
  }
  if (d.hexbladeCurse) {
    toggles.push(<Toggle key="curse" checked={s.hexCurse} onChange={set.setHexCurse}
      label={`咒劍詛咒（傷害 +${profBonus}、致命一擊所需點數 −1）`} />);
  }
  if (d.colossusOk) {
    toggles.push(<Toggle key="colossus" checked={s.colossus} onChange={set.setColossus} disabled={unarmed}
      label="巨像屠夫（目標生命值未滿：每回合一次 +1d8）" />);
  }
  if (d.hordeBreaker) {
    toggles.push(<Toggle key="horde" checked={s.horde} onChange={set.setHorde} disabled={unarmed}
      label="滅族者（另一個敵人在 1.5 公尺內：每回合多攻擊一次）" />);
  }
  if (d.tigerAspect) {
    toggles.push(<Toggle key="tiger" checked={s.tiger} onChange={set.setTiger}
      label="野獸面貌：老虎（目標流血或中毒：命中 + 力量調整值）" />);
  }
  if (d.symbioticOk) {
    toggles.push(<Toggle key="symb" checked={s.symbiotic} onChange={set.setSymbiotic}
      label="共生實體（每次命中 +1d6 黯蝕）" />);
  }
  if (d.cleaverOk) {
    toggles.push(<Toggle key="cleaver" checked={s.cleaver} onChange={set.setCleaver} disabled={!rage || unarmed}
      label="元素戰刃（狂暴時武器 +1d6）" />);
  }
  if (d.bhaalistArmour) {
    toggles.push(<Toggle key="murder" checked={s.murderAura} onChange={set.setMurderAura}
      disabled={weapon.damageType !== '穿刺'}
      label="謀殺靈光（目標對穿刺易傷，穿刺武器傷害 ×2）" />);
  }
  const auto: string[] = [];
  if (d.swarmDice) auto.push(`蜂聚叢集${d.swarmKind ? `（${d.swarmKind}）` : '（未選種類）'}：每回合第一次命中 +${d.swarmDice}`);
  if (d.divineStrike && !unarmed) auto.push('神聖打擊：每回合第一次武器命中 +1d8');
  if (d.auraOfHate && !weapon.ranged && !unarmed) auto.push(`仇恨靈光：近戰武器傷害 +${Math.max(1, cha)}`);
  if (d.stalkersFlurry) auto.push('迅影連擊：攻擊未命中時再攻擊一次（每回合一次）');
  if (toggles.length === 0 && auto.length === 0 && !d.supDie) return null;
  return (
    <div className="space-y-1.5 rounded-md bg-violet-500/5 px-2 py-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-violet-300/90">職業特性</span>
        {d.supDie && (
          <select value={s.manoeuvres} onChange={(e) => set.setManoeuvres(Number(e.target.value))}
            disabled={unarmed}
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200 disabled:opacity-40">
            <option value={0}>不用戰技</option>
            {Array.from({ length: Math.min(r.attacks, d.supCount) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>戰技每回合 {n} 次（命中 +{d.supDie}）</option>
            ))}
          </select>
        )}
        {d.precisionOk && (
          <select value={s.precision} onChange={(e) => set.setPrecision(Number(e.target.value))}
            disabled={unarmed}
            className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200 disabled:opacity-40">
            <option value={0}>不用精準攻擊</option>
            {Array.from({ length: Math.min(r.attacks, d.supCount) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>精準攻擊 {n} 次（命中 +{d.supDie}）</option>
            ))}
          </select>
        )}
        {d.riposteOk && (
          <Toggle checked={s.riposte} onChange={set.setRiposte} disabled={!reactionOn || unarmed || !!weapon.ranged}
            label={`反擊（反應攻擊 +${d.supDie}；要先開「反應攻擊」）`} />
        )}
        {toggles}
      </div>
      {d.supDie && (
        <div className="text-zinc-500">
          卓越骰子 {d.supCount} 顆（每短休恢復，戰技、精準攻擊、反擊共用）；推撞、摔絆、繳械、恐嚇攻擊命中時加卓越骰子傷害
          {s.manoeuvres + s.precision + (s.riposte && reactionOn ? 1 : 0) > d.supCount && <span className="text-red-300">；每回合用量超過卓越骰子數</span>}
        </div>
      )}
      {auto.length > 0 && <div className="text-zinc-500">{auto.join('；')}</div>}
    </div>
  );
}
