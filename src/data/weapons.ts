// 武器資料：傷害骰、傷害類型、屬性、簡易／軍用分類取自遊戲 Stats/Generated/Data/Weapon.txt（WPN_*），
// 中文名與屬性名稱取自官方繁中語言檔

export interface WeaponDef {
  id: string;
  name: string;
  nameEn: string;
  /** 傷害骰，如 "1d8"、"2d6" */
  dice: string;
  /** 使用屬性：STR / DEX / finesse（靈巧：取力量或敏捷較高者） */
  ability: 'STR' | 'DEX' | 'finesse';
  damageType: string;
  /** 簡易武器／軍用武器（徒手打擊不屬於任何一類） */
  category?: 'simple' | 'martial';
  twoHanded?: boolean;
  heavy?: boolean;
  ranged?: boolean;
  light?: boolean;
  /** 兩用：雙手持用時的傷害骰 */
  versatileDice?: string;
  /** 額外範圍（2.5 公尺） */
  reach?: boolean;
  /** 可投擲 */
  thrown?: boolean;
  /** 遠程武器射程（公尺） */
  range?: number;
}

export const WEAPONS: WeaponDef[] = [
  // ---- 軍用近戰 ----
  { id: 'greatsword', name: '巨劍', nameEn: 'Greatsword', dice: '2d6', ability: 'STR', damageType: '揮砍', category: 'martial', twoHanded: true, heavy: true },
  { id: 'greataxe', name: '巨斧', nameEn: 'Greataxe', dice: '1d12', ability: 'STR', damageType: '揮砍', category: 'martial', twoHanded: true, heavy: true },
  { id: 'maul', name: '巨錘', nameEn: 'Maul', dice: '2d6', ability: 'STR', damageType: '鈍擊', category: 'martial', twoHanded: true, heavy: true },
  { id: 'halberd', name: '長戟', nameEn: 'Halberd', dice: '1d10', ability: 'STR', damageType: '揮砍', category: 'martial', twoHanded: true, heavy: true, reach: true },
  { id: 'glaive', name: '長柄刀', nameEn: 'Glaive', dice: '1d10', ability: 'STR', damageType: '揮砍', category: 'martial', twoHanded: true, heavy: true, reach: true },
  { id: 'pike', name: '長矛', nameEn: 'Pike', dice: '1d10', ability: 'STR', damageType: '穿刺', category: 'martial', twoHanded: true, heavy: true, reach: true },
  { id: 'longsword', name: '長劍', nameEn: 'Longsword', dice: '1d8', ability: 'STR', damageType: '揮砍', category: 'martial', versatileDice: '1d10' },
  { id: 'battleaxe', name: '戰斧', nameEn: 'Battleaxe', dice: '1d8', ability: 'STR', damageType: '揮砍', category: 'martial', versatileDice: '1d10' },
  { id: 'warhammer', name: '戰錘', nameEn: 'Warhammer', dice: '1d8', ability: 'STR', damageType: '鈍擊', category: 'martial', versatileDice: '1d10' },
  { id: 'trident', name: '三叉戟', nameEn: 'Trident', dice: '1d6', ability: 'STR', damageType: '穿刺', category: 'martial', versatileDice: '1d8', thrown: true },
  { id: 'morningstar', name: '釘頭錘', nameEn: 'Morningstar', dice: '1d8', ability: 'STR', damageType: '穿刺', category: 'martial' },
  { id: 'flail', name: '鏈枷', nameEn: 'Flail', dice: '1d8', ability: 'STR', damageType: '鈍擊', category: 'martial' },
  { id: 'war-pick', name: '戰鎬', nameEn: 'War Pick', dice: '1d8', ability: 'STR', damageType: '穿刺', category: 'martial' },
  { id: 'rapier', name: '刺劍', nameEn: 'Rapier', dice: '1d8', ability: 'finesse', damageType: '穿刺', category: 'martial' },
  { id: 'shortsword', name: '短劍', nameEn: 'Shortsword', dice: '1d6', ability: 'finesse', damageType: '穿刺', category: 'martial', light: true },
  { id: 'scimitar', name: '彎刀', nameEn: 'Scimitar', dice: '1d6', ability: 'finesse', damageType: '揮砍', category: 'martial', light: true },
  // ---- 簡易近戰 ----
  { id: 'spear', name: '短矛', nameEn: 'Spear', dice: '1d6', ability: 'STR', damageType: '穿刺', category: 'simple', versatileDice: '1d8', thrown: true },
  { id: 'quarterstaff', name: '長棍', nameEn: 'Quarterstaff', dice: '1d6', ability: 'STR', damageType: '鈍擊', category: 'simple', versatileDice: '1d8' },
  { id: 'greatclub', name: '巨棒', nameEn: 'Greatclub', dice: '1d8', ability: 'STR', damageType: '鈍擊', category: 'simple', twoHanded: true },
  { id: 'mace', name: '硬頭錘', nameEn: 'Mace', dice: '1d6', ability: 'STR', damageType: '鈍擊', category: 'simple' },
  { id: 'javelin', name: '標槍', nameEn: 'Javelin', dice: '1d6', ability: 'STR', damageType: '穿刺', category: 'simple', thrown: true },
  { id: 'handaxe', name: '手斧', nameEn: 'Handaxe', dice: '1d6', ability: 'STR', damageType: '揮砍', category: 'simple', light: true, thrown: true },
  { id: 'dagger', name: '匕首', nameEn: 'Dagger', dice: '1d4', ability: 'finesse', damageType: '穿刺', category: 'simple', light: true, thrown: true },
  { id: 'club', name: '短棒', nameEn: 'Club', dice: '1d4', ability: 'STR', damageType: '鈍擊', category: 'simple', light: true },
  { id: 'light-hammer', name: '輕錘', nameEn: 'Light Hammer', dice: '1d4', ability: 'STR', damageType: '鈍擊', category: 'simple', light: true, thrown: true },
  { id: 'sickle', name: '鐮刀', nameEn: 'Sickle', dice: '1d4', ability: 'STR', damageType: '揮砍', category: 'simple', light: true },
  // ---- 遠程 ----
  { id: 'longbow', name: '長弓', nameEn: 'Longbow', dice: '1d8', ability: 'DEX', damageType: '穿刺', category: 'martial', ranged: true, twoHanded: true, heavy: true, range: 18 },
  { id: 'heavy-crossbow', name: '重弩', nameEn: 'Heavy Crossbow', dice: '1d10', ability: 'DEX', damageType: '穿刺', category: 'martial', ranged: true, twoHanded: true, heavy: true, range: 18 },
  { id: 'hand-crossbow', name: '手弩', nameEn: 'Hand Crossbow', dice: '1d6', ability: 'DEX', damageType: '穿刺', category: 'martial', ranged: true, light: true, range: 15 },
  { id: 'shortbow', name: '短弓', nameEn: 'Shortbow', dice: '1d6', ability: 'DEX', damageType: '穿刺', category: 'simple', ranged: true, twoHanded: true, range: 18 },
  { id: 'light-crossbow', name: '輕弩', nameEn: 'Light Crossbow', dice: '1d8', ability: 'DEX', damageType: '穿刺', category: 'simple', ranged: true, twoHanded: true, range: 18 },
  { id: 'sling', name: '投石索', nameEn: 'Sling', dice: '1d4', ability: 'DEX', damageType: '鈍擊', category: 'simple', ranged: true, range: 18 },
  { id: 'dart', name: '飛鏢', nameEn: 'Dart', dice: '1d4', ability: 'finesse', damageType: '穿刺', category: 'simple', ranged: true, range: 18 },
  // ---- 其他 ----
  { id: 'unarmed', name: '徒手打擊（武僧武術）', nameEn: 'Unarmed Strike', dice: '1d4', ability: 'finesse', damageType: '鈍擊' },
];

export const WEAPON_MAP: Record<string, WeaponDef> = Object.fromEntries(
  WEAPONS.map((w) => [w.id, w]),
);

export const WEAPON_CATEGORY_NAME = { simple: '簡易武器', martial: '軍用武器' } as const;

/** 武器屬性標籤（官方繁中用語） */
export function weaponTags(w: WeaponDef): string[] {
  const tags: string[] = [];
  if (w.ability === 'finesse' && w.id !== 'unarmed') tags.push('靈巧');
  if (w.light) tags.push('輕型');
  if (w.heavy) tags.push('重型');
  if (w.twoHanded) tags.push('雙手');
  if (w.versatileDice) tags.push(`兩用（${w.versatileDice}）`);
  if (w.reach) tags.push('額外範圍');
  if (w.thrown) tags.push('投擲');
  if (w.range) tags.push(`射程 ${w.range} 公尺`);
  return tags;
}
