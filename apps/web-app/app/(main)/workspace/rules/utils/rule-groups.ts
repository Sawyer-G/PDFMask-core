'use client';

import { SensitiveCategoryId } from '@/lib/ai/categories';

export type RecognizedField = {
  id: string;
  label: string;
  /**
   * 字段描述信息，用于提供更详细的说明。
   *
   * 注意：此字段目前在实际的判断逻辑中未被使用，仅作为文档和未来扩展用途。
   * 当前所有判断逻辑（如 mapFieldIdsToCategories）只使用 id、label 和 categoryId。
   * 未来可用于 UI 提示、帮助文档或可访问性增强。
   */
  description?: string;
  /**
   * 映射到后端支持的敏感信息类别。
   * 如果为 undefined，则视为自定义类别，会通过 label 传递给后端。
   */
  categoryId?: SensitiveCategoryId;
};

export type FieldCombination = {
  id: string;
  label: string;
  description?: string;
  fieldIds: string[];
  customCategories?: string[];
};

export const RULE_GROUPS_STORAGE_KEY = 'pdfredact-rule-groups';

/**
 * 默认识别的敏感信息字段列表
 *
 * 设计原则：
 * 1. 通用性：优先使用国际通用的敏感信息类型
 * 2. 分类清晰：按照信息类型分类，避免重复
 * 3. 映射完整：尽量映射到后端支持的类别，减少自定义类别
 * 4. 覆盖全面：涵盖个人信息、金融信息、工作信息等主要类别
 *
 * 注意：字段中的 description 属性目前仅用于文档说明，在实际的判断逻辑中未被使用。
 * 所有判断逻辑（如 mapFieldIdsToCategories、字段选择等）只依赖 id、label 和 categoryId。
 */
export const defaultRecognizedFields: RecognizedField[] = [
  // ========== 个人信息类 ==========
  { id: 'fullName', label: '姓名', categoryId: 'name', description: '个人姓名' },
  { id: 'gender', label: '性别', categoryId: 'gender', description: '性别信息' },
  { id: 'birthDate', label: '出生日期', categoryId: 'date', description: '出生日期或年龄相关日期' },
  { id: 'age', label: '年龄', categoryId: 'age', description: '年龄信息' },
  { id: 'address', label: '地址', categoryId: 'address', description: '居住地址、通信地址等' },

  // ========== 身份证明类 ==========
  { id: 'nationalId', label: '身份证号', categoryId: 'id_number', description: '身份证号码' },
  { id: 'passport', label: '护照号', categoryId: 'passport', description: '护照号码' },
  { id: 'otherId', label: '其他证件号', description: '驾驶证、居住证、社保号等其他证件号码' },

  // ========== 联系方式类 ==========
  { id: 'phone', label: '手机号', categoryId: 'phone_number', description: '手机号码、电话号码' },
  { id: 'email', label: '邮箱', categoryId: 'email', description: '电子邮箱地址' },

  // ========== 金融信息类 ==========
  { id: 'bankAccount', label: '银行账号', categoryId: 'bank_card', description: '银行账号、银行卡号、信用卡号' },
  { id: 'taxId', label: '税号', description: '纳税人识别号、税务登记号等' },
  { id: 'salary', label: '薪资', description: '薪资、收入等财务信息' },

  // ========== 工作信息类 ==========
  { id: 'companyName', label: '公司/组织名称', description: '公司名称、组织名称、机构名称' },
  { id: 'position', label: '职位/职务', description: '职位、职务、职称等' },
  { id: 'employeeId', label: '员工编号', description: '工号、员工编号、员工ID等' },

  // ========== 法律/合同信息类 ==========
  { id: 'contractNumber', label: '合同/协议编号', description: '合同编号、协议编号、案件编号等' },
];

export const defaultSystemCombinations: FieldCombination[] = [
  {
    id: 'all',
    label: '全部字段',
    description: '选择所有已识别的字段',
    fieldIds: [], // 初始化时会填充
  },
  {
    id: 'basic-info',
    label: '基础信息',
    description: '姓名、性别、出生日期、年龄、联系方式等基础身份信息',
    fieldIds: ['fullName', 'gender', 'birthDate', 'age', 'phone', 'email', 'address'],
  },
  {
    id: 'identity',
    label: '身份证明',
    description: '身份证、护照及其他证件号码',
    fieldIds: ['nationalId', 'passport', 'otherId'],
  },
  {
    id: 'financial',
    label: '金融信息',
    description: '银行账号、税号、薪资等金融相关信息',
    fieldIds: ['bankAccount', 'taxId', 'salary'],
  },
  {
    id: 'corporate',
    label: '工作信息',
    description: '公司名称、职位、员工编号等工作相关信息',
    fieldIds: ['companyName', 'position', 'employeeId'],
  },
  {
    id: 'legal',
    label: '法律/合同信息',
    description: '合同编号、协议编号、案件编号等法律相关信息',
    fieldIds: ['contractNumber'],
  },
];

export const SYSTEM_RULE_GROUP_IDS = new Set(defaultSystemCombinations.map((c) => c.id));

export const isSystemRuleGroup = (id: string): boolean => SYSTEM_RULE_GROUP_IDS.has(id);

export const loadUserRuleGroups = (): FieldCombination[] => {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(RULE_GROUPS_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as FieldCombination[];
    }
  } catch (error) {
    console.error('Failed to load user rule groups:', error);
  }
  return [];
};

export const saveUserRuleGroups = (ruleGroups: FieldCombination[]): void => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(RULE_GROUPS_STORAGE_KEY, JSON.stringify(ruleGroups));
  } catch (error) {
    console.error('Failed to save user rule groups:', error);
  }
};

export const getAllRuleGroups = (): FieldCombination[] => {
  const userGroups = loadUserRuleGroups();
  return [...defaultSystemCombinations, ...userGroups];
};

const CUSTOM_CATEGORY_ALLOWED_REGEX = /^[\u4e00-\u9fa5A-Za-z]+$/;

export const validateCustomCategoryLabel = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return '请输入自定义类别';
  }

  if (!CUSTOM_CATEGORY_ALLOWED_REGEX.test(trimmed)) {
    return '仅支持输入中文或英文字母';
  }

  const chineseMatches = trimmed.match(/[\u4e00-\u9fa5]/g) ?? [];
  const englishMatches = trimmed.match(/[A-Za-z]/g) ?? [];

  if (chineseMatches.length > 0 && englishMatches.length === 0) {
    if (chineseMatches.length > 10) {
      return '中文内容长度不能超过10个字符';
    }
  } else if (englishMatches.length > 0 && chineseMatches.length === 0) {
    if (englishMatches.length > 20) {
      return '英文内容长度不能超过20个字母';
    }
  } else {
    if (chineseMatches.length > 10) {
      return '中文字符不能超过10个';
    }
    if (englishMatches.length > 20) {
      return '英文字符不能超过20个';
    }
  }

  return null;
};

/**
 * 根据字段 ID 自动映射到后端的标准分类 ID 或自定义分类名称
 */
export const mapFieldIdsToCategories = (
  fieldIds: string[],
  availableFields: RecognizedField[] = defaultRecognizedFields
): { selectedCategories: SensitiveCategoryId[]; customCategories: string[] } => {
  const selectedCategorySet = new Set<SensitiveCategoryId>();
  const customCategorySet = new Set<string>();

  const fieldMap = new Map(availableFields.map((f) => [f.id, f]));

  fieldIds.forEach((fieldId) => {
    const field = fieldMap.get(fieldId);
    if (!field) return;

    if (field.categoryId) {
      selectedCategorySet.add(field.categoryId);
    } else {
      customCategorySet.add(field.label);
    }
  });

  return {
    selectedCategories: Array.from(selectedCategorySet),
    customCategories: Array.from(customCategorySet),
  };
};

/**
 * 帮助方法：将字段 ID 列表转换为布尔 Map，方便旧代码兼容
 */
export const fieldIdsToRecord = (fieldIds: string[]): Record<string, boolean> => {
  const record: Record<string, boolean> = {};
  fieldIds.forEach((id) => {
    record[id] = true;
  });
  return record;
};
