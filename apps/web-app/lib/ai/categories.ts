import { DeploymentRegion, getRegionConfig } from '@/lib/config/region';

export type SensitiveCategoryId =
  | 'name'
  | 'phone_number'
  | 'age'
  | 'gender'
  | 'id_number'
  | 'email'
  | 'address'
  | 'date'
  | 'bank_card'
  | 'passport'
  | 'manual_custom'
  | 'custom';

export type SensitiveCategory = {
  id: SensitiveCategoryId;
  displayName: string;
  aliases: string[];
};

const GLOBAL_DEFAULT_CATEGORIES: SensitiveCategory[] = [
  { id: 'name', displayName: '姓名/Name', aliases: ['name', 'full name', 'first name', 'last name', '姓名', '名字', '姓氏'] },
  { id: 'phone_number', displayName: '手机号/Phone Number', aliases: ['phone', 'phone number', 'mobile', '手机号', '电话', '联系电话'] },
  { id: 'age', displayName: '年龄/Age', aliases: ['age', '年龄', '周岁'] },
  { id: 'gender', displayName: '性别/Gender', aliases: ['gender', 'sex', '性别', '男', '女'] },
  { id: 'id_number', displayName: '身份证/ID Number', aliases: ['id', 'id number', '身份证', '身份证号'] },
  { id: 'email', displayName: '邮箱/Email', aliases: ['email', '电子邮箱', '邮箱'] },
  { id: 'address', displayName: '地址/Address', aliases: ['address', '住址', '地址', '所在地'] },
  { id: 'date', displayName: '日期/Date', aliases: ['date', '日期', '出生日期', '有效期'] },
  { id: 'bank_card', displayName: '银行卡/Bank Card', aliases: ['bank card', 'card number', '银行卡', '银行卡号'] },
  { id: 'passport', displayName: '护照/Passport', aliases: ['passport', '护照', '护照号'] },
  { id: 'manual_custom', displayName: '自定义敏感信息/Manual Redaction', aliases: ['manual', 'manual custom', 'manual redaction', '自定义敏感信息'] },
];

const CHINA_DEFAULT_CATEGORIES: SensitiveCategory[] = [
  { id: 'name', displayName: '姓名', aliases: ['姓名', '名字', '姓氏', 'name'] },
  { id: 'phone_number', displayName: '手机号', aliases: ['手机号', '手机', '电话', '联系电话', 'phone'] },
  { id: 'age', displayName: '年龄', aliases: ['年龄', '周岁', 'age'] },
  { id: 'gender', displayName: '性别', aliases: ['性别', '男', '女', 'gender'] },
  { id: 'id_number', displayName: '身份证号码', aliases: ['身份证', '身份证号', '证件号码', 'id number'] },
  { id: 'email', displayName: '邮箱', aliases: ['邮箱', '电子邮箱', 'email'] },
  { id: 'address', displayName: '地址', aliases: ['地址', '住址', '所在地', 'address'] },
  { id: 'date', displayName: '日期', aliases: ['日期', '出生日期', '有效期', 'date'] },
  { id: 'bank_card', displayName: '银行卡', aliases: ['银行卡', '银行卡号', 'card number'] },
  { id: 'passport', displayName: '护照', aliases: ['护照', '护照号', 'passport'] },
  { id: 'manual_custom', displayName: '自定义敏感信息', aliases: ['自定义敏感信息', '手动脱敏', 'manual', 'manual custom'] },
];

export function getDefaultSensitiveCategories(): SensitiveCategory[] {
  const { region } = getRegionConfig();
  return region === DeploymentRegion.CHINA ? CHINA_DEFAULT_CATEGORIES : GLOBAL_DEFAULT_CATEGORIES;
}

export function normalizeSelectedCategories(
  selectedCategories: string[] | undefined,
  customCategories: string[] | undefined
): { normalizedIds: SensitiveCategoryId[]; normalizedCustoms: string[] } {
  const defaults = getDefaultSensitiveCategories();
  const idSet = new Set<SensitiveCategoryId>();
  const customSet = new Set<string>();

  const all = (selectedCategories ?? []).map((s) => String(s).toLowerCase().trim());
  for (const s of all) {
    const matched = defaults.find(
      (c) => c.id === s || c.aliases.some((a) => a.toLowerCase() === s)
    );
    if (matched) idSet.add(matched.id);
  }

  for (const c of customCategories ?? []) {
    const v = String(c).trim();
    if (v.length > 0) customSet.add(v);
  }

  return { normalizedIds: Array.from(idSet), normalizedCustoms: Array.from(customSet) };
}
