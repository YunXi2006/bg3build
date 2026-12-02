// 護甲資料：AC、類型、隱匿劣勢取自遊戲 Stats/Generated/Data/Armor.txt，中文名取自官方繁中語言檔

export type ArmourType = 'light' | 'medium' | 'heavy';

export interface ArmourDef {
  id: string;
  name: string;
  nameEn: string;
  /** 基礎 AC */
  ac: number;
  type: ArmourType;
  /** 隱匿檢定劣勢（中甲大師可免除中甲的劣勢） */
  stealthDis?: boolean;
}

export const ARMOURS: ArmourDef[] = [
  { id: 'padded', name: '布甲', nameEn: 'Padded Armour', ac: 11, type: 'light' },
  { id: 'leather', name: '皮甲', nameEn: 'Leather Armour', ac: 11, type: 'light' },
  { id: 'studded-leather', name: '鑲釘皮甲', nameEn: 'Studded Leather Armour', ac: 12, type: 'light' },
  { id: 'hide', name: '獸皮甲', nameEn: 'Hide Armour', ac: 12, type: 'medium' },
  { id: 'chain-shirt', name: '鍊甲衫', nameEn: 'Chain Shirt', ac: 13, type: 'medium' },
  { id: 'scale-mail', name: '鱗甲', nameEn: 'Scale Mail', ac: 14, type: 'medium', stealthDis: true },
  { id: 'breastplate', name: '胸甲', nameEn: 'Breastplate', ac: 14, type: 'medium' },
  { id: 'half-plate', name: '半身甲', nameEn: 'Half Plate Armour', ac: 15, type: 'medium', stealthDis: true },
  { id: 'ring-mail', name: '環甲', nameEn: 'Ring Mail Armour', ac: 14, type: 'heavy', stealthDis: true },
  { id: 'chain-mail', name: '鍊甲', nameEn: 'Chain Mail', ac: 16, type: 'heavy', stealthDis: true },
  { id: 'splint', name: '板條甲', nameEn: 'Splint Armour', ac: 17, type: 'heavy', stealthDis: true },
  { id: 'plate', name: '板甲', nameEn: 'Plate Armour', ac: 18, type: 'heavy', stealthDis: true },
];

export const ARMOUR_MAP: Record<string, ArmourDef> = Object.fromEntries(ARMOURS.map((a) => [a.id, a]));

export const ARMOUR_TYPE_NAME: Record<ArmourType, string> = { light: '輕甲', medium: '中甲', heavy: '重甲' };

/** 盾牌 AC +2 */
export const SHIELD_AC = 2;
