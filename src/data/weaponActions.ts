// 武器動作（遊戲 Weapon.txt 基本武器的 BoostsOnEquipMainHand 解鎖的法術；Spell_Target／Zone／Rush／Projectile／Shout）。
// 都是每短休一次（Cooldown OncePerShortRest），需要擅長該武器（IsProficientWithEquippedWeapon）。
// 名稱與狀態名稱取自官方繁體中文語言檔。豁免 DC 是遊戲的 ManeuverSaveDC（多數 +2）。

export type WeaponActionCost = 'action' | 'bonus' | 'movement';

export interface WeaponActionDef {
  id: string;
  name: string;
  nameEn: string;
  /** action：取代整個攻擊動作（沒有額外攻擊）；bonus：附贈行動；movement：犧牲 6 公尺移動，本回合增益 */
  cost: WeaponActionCost;
  /**
   * weapon：武器傷害（MainMeleeWeapon／MainRangedWeapon）
   * half：武器傷害減半，最多 3 個目標（劈砍）
   * improvised：1d4 + 力量或敏捷（ImprovisedWeapon + max(DEX, STR)）
   * plain：1d4 鈍擊，不加調整值
   */
  damage?: 'weapon' | 'half' | 'improvised' | 'plain';
  /** 傷害類型固定（不是武器的類型） */
  damageType?: string;
  ranged?: boolean;
  /** 備戰：本回合（近戰／遠程）傷害骰低於等於此值就重擲取高（遊戲 Reroll(Damage, N, false)） */
  brace?: { threshold: number; ranged: boolean };
  /** 準備：本回合近戰攻擊額外 max(1, 力量調整值) */
  prepare?: boolean;
  /** 命中後的附帶效果 */
  rider?: string;
}

export const WEAPON_ACTIONS: WeaponActionDef[] = [
  { id: 'lacerate', name: '割裂', nameEn: 'Lacerate', cost: 'action', damage: 'weapon',
    rider: '體質豁免失敗則流血 2 回合（每回合開始 2 揮砍，體質豁免劣勢）' },
  { id: 'cleave', name: '劈砍', nameEn: 'Cleave', cost: 'action', damage: 'half',
    rider: '一次攻擊至多 3 個敵人，各自擲攻擊' },
  { id: 'piercing-strike', name: '穿刺打擊', nameEn: 'Piercing Strike', cost: 'action', damage: 'weapon',
    rider: '體質豁免失敗則開放傷口 2 回合（每次被攻擊命中多受 2 穿刺）' },
  { id: 'concussive-smash', name: '震盪猛擊', nameEn: 'Concussive Smash', cost: 'action', damage: 'weapon',
    rider: '體質豁免失敗則眩暈 2 回合（不能反應、敏捷不加 AC）' },
  { id: 'rush-attack', name: '突進攻擊', nameEn: 'Rush Attack', cost: 'action', damage: 'improvised', damageType: '穿刺',
    rider: '衝向目標；力量豁免失敗則失衡（對它的攻擊具優勢）' },
  { id: 'maiming-strike', name: '跛足打擊', nameEn: 'Maiming Strike', cost: 'action', damage: 'improvised',
    rider: '體質豁免失敗則跛足 2 回合（無法移動）' },
  { id: 'backbreaker', name: '摔翻打擊', nameEn: 'Backbreaker', cost: 'action', damage: 'improvised',
    rider: '力量豁免失敗則倒伏 2 回合' },
  { id: 'disarming-strike', name: '繳械打擊', nameEn: 'Disarming Strike', cost: 'action', damage: 'improvised',
    rider: '力量豁免失敗則武器掉下！' },
  { id: 'heartstopper', name: '驚心打擊', nameEn: 'Heartstopper', cost: 'action', damage: 'improvised',
    rider: '體質豁免失敗則胸外傷 2 回合（少一個動作）' },
  { id: 'weakening-strike', name: '弱化打擊', nameEn: 'Weakening Strike', cost: 'action', damage: 'improvised',
    rider: '力量豁免失敗則弱腕 2 回合（攻擊擲骰劣勢）' },
  { id: 'topple', name: '摔絆', nameEn: 'Topple', cost: 'action', damage: 'plain', damageType: '鈍擊',
    rider: '敏捷豁免失敗則倒伏' },
  { id: 'pommel-strike', name: '劍柄打擊', nameEn: 'Pommel Strike', cost: 'bonus', damage: 'plain', damageType: '鈍擊',
    rider: '體質豁免失敗則眩暈 2 回合' },
  { id: 'flourish', name: '華舞', nameEn: 'Flourish', cost: 'bonus', damage: 'plain', damageType: '鈍擊',
    rider: '敏捷豁免失敗則失衡（下一次對它的攻擊具優勢）' },
  { id: 'piercing-shot', name: '穿刺射擊', nameEn: 'Piercing Shot', cost: 'action', damage: 'weapon', ranged: true,
    rider: '體質豁免失敗則開放傷口 2 回合（強弩專家：4 回合）' },
  { id: 'hamstring-shot', name: '腿筋射擊', nameEn: 'Hamstring Shot', cost: 'action', damage: 'weapon', ranged: true,
    rider: '體質豁免失敗則傷筋 2 回合（移動速度減半）' },
  { id: 'headcrack', name: '裂顱碎擊', nameEn: 'Headcrack', cost: 'action', damage: 'weapon', damageType: '鈍擊', ranged: true,
    rider: '體質豁免失敗則眩暈 2 回合' },
  { id: 'mobile-shot', name: '移動射擊', nameEn: 'Mobile Shot', cost: 'bonus', damage: 'weapon', ranged: true,
    rider: '附贈行動射擊一次' },
  { id: 'brace-melee', name: '備戰（近戰）', nameEn: 'Brace (Melee)', cost: 'movement', brace: { threshold: 9, ranged: false } },
  { id: 'brace-ranged', name: '備戰（遠端）', nameEn: 'Brace (Ranged)', cost: 'movement', brace: { threshold: 7, ranged: true } },
  { id: 'brace-crossbow', name: '備戰（遠端）', nameEn: 'Brace (Ranged)', cost: 'movement', brace: { threshold: 9, ranged: true } },
  { id: 'prepare', name: '準備', nameEn: 'Prepare', cost: 'movement', prepare: true },
];

export const WEAPON_ACTION_MAP: Record<string, WeaponActionDef> = Object.fromEntries(
  WEAPON_ACTIONS.map((a) => [a.id, a]),
);

/** 基本武器（data/weapons 的 id）解鎖的武器動作 */
export const WEAPON_ACTIONS_BY_BASE: Record<string, string[]> = {
  battleaxe: ['cleave', 'lacerate', 'maiming-strike'],
  club: ['concussive-smash'],
  dagger: ['piercing-strike'],
  dart: ['brace-ranged'],
  flail: ['concussive-smash', 'weakening-strike'],
  glaive: ['rush-attack', 'lacerate', 'brace-melee'],
  greataxe: ['cleave', 'lacerate', 'prepare'],
  greatclub: ['concussive-smash'],
  greatsword: ['pommel-strike', 'lacerate', 'cleave'],
  halberd: ['rush-attack', 'lacerate', 'cleave'],
  handaxe: ['lacerate'],
  'hand-crossbow': ['piercing-shot', 'mobile-shot'],
  'heavy-crossbow': ['piercing-shot', 'brace-crossbow'],
  javelin: ['piercing-strike'],
  'light-crossbow': ['piercing-shot'],
  'light-hammer': ['concussive-smash'],
  longbow: ['hamstring-shot', 'brace-ranged'],
  longsword: ['pommel-strike', 'lacerate', 'rush-attack'],
  mace: ['concussive-smash'],
  maul: ['backbreaker', 'concussive-smash'],
  morningstar: ['heartstopper', 'concussive-smash'],
  pike: ['rush-attack', 'piercing-strike', 'brace-melee'],
  quarterstaff: ['topple'],
  rapier: ['flourish', 'piercing-strike', 'weakening-strike'],
  scimitar: ['flourish', 'lacerate'],
  shortbow: ['hamstring-shot'],
  shortsword: ['flourish', 'piercing-strike'],
  sickle: ['lacerate'],
  sling: ['headcrack'],
  spear: ['rush-attack'],
  trident: ['rush-attack', 'piercing-strike', 'disarming-strike'],
  warhammer: ['backbreaker', 'concussive-smash', 'weakening-strike'],
  'war-pick': ['maiming-strike', 'piercing-strike', 'weakening-strike'],
};
