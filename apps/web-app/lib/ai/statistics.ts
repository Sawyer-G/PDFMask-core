/* eslint-disable no-continue */
import { SensitiveCategoryId, getDefaultSensitiveCategories } from './categories';

/**
 * 统计敏感信息的矩形框数据
 */
export type RectangleWithLabels = {
  sensitive: boolean;
  labels?: string[];
  [key: string]: any;
};

/**
 * 敏感信息统计结果
 */
export type RedactionStatistics = {
  /** 总敏感信息数量（去重后的文本数量） */
  total: number;
  /** 按类别统计的数量 */
  byCategory: Record<string, number>;
  /** 用户选择的敏感信息类别列表 */
  selectedCategories: string[];
  /** 自定义类别列表 */
  customCategories: string[];
  /** 按类别统计的详细信息（包含文本示例，用于未来扩展） */
  details?: Record<string, {
    count: number;
    /** 未来可扩展：示例文本列表（可选） */
    samples?: string[];
  }>;
};

/**
 * 计算敏感信息统计
 *
 * @param rectangles - 按页组织的矩形框数组，每个矩形包含 labels 字段
 * @param selectedCategories - 用户选择的敏感信息类别ID列表
 * @param customCategories - 用户自定义的敏感信息类别名称列表
 * @returns 统计结果
 */
export function calculateRedactionStatistics(
  rectangles: RectangleWithLabels[][],
  selectedCategories: SensitiveCategoryId[] = [],
  customCategories: string[] = []
): RedactionStatistics {
  const categoryCounts: Record<string, number> = {};
  const categorySamples: Record<string, Set<string>> = {};

  const processedKeys = new Set<string>();

  for (const page of rectangles) {
    for (const rect of page) {
      // eslint-disable-next-line no-continue
      if (!rect.sensitive || !rect.labels || rect.labels.length === 0) {
        continue;
      }

      const rawText = typeof rect.text === 'string' ? rect.text.trim() : '';
      const fallbackKey = rect.id
        ? `id:${rect.id}`
        : `box:${rect.x ?? 0},${rect.y ?? 0},${rect.width ?? 0},${rect.height ?? 0}`;
      const uniqueKey = rawText ? `text:${rawText.toLowerCase()}` : fallbackKey;
      const isNewKey = !processedKeys.has(uniqueKey);

      for (const label of rect.labels) {
        if (!categoryCounts[label]) {
          categoryCounts[label] = 0;
          categorySamples[label] = new Set();
        }

        if (isNewKey) {
          categoryCounts[label]++;
        }

        if (rawText) {
          if (categorySamples[label].size < 10) {
            categorySamples[label].add(rawText);
          }
        }
      }

      if (isNewKey) {
        processedKeys.add(uniqueKey);
      }
    }
  }

  const total = processedKeys.size;

  const details: Record<string, { count: number; samples?: string[] }> = {};
  for (const [category, count] of Object.entries(categoryCounts)) {
    details[category] = {
      count,
      // samples: Array.from(categorySamples[category]).slice(0, 5),
    };
  }

  const allSelectedCategories = [...selectedCategories, ...customCategories];

  return {
    total,
    byCategory: categoryCounts,
    selectedCategories: allSelectedCategories,
    customCategories,
    details,
  };
}

/**
 * 获取类别显示名称
 * 用于将类别ID映射为用户友好的显示名称
 */
export function getCategoryDisplayName(categoryId: string): string {
  const categories = getDefaultSensitiveCategories();
  const category = categories.find(c => c.id === categoryId);
  return category ? category.displayName : categoryId;
}

/**
 * 格式化统计数据为显示格式
 * 返回按数量排序的类别统计列表
 */
export function formatStatisticsForDisplay(
  statistics: RedactionStatistics
): Array<{ categoryId: string; displayName: string; count: number }> {
  const result = Object.entries(statistics.byCategory)
    .map(([categoryId, count]) => ({
      categoryId,
      displayName: getCategoryDisplayName(categoryId),
      count,
    }))
    .sort((a, b) => b.count - a.count); // 按数量降序排序

  return result;
}
