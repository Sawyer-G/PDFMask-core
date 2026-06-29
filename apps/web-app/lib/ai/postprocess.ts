/* eslint-disable no-continue */
import { SensitiveCategoryId } from './categories';

export type TokenLike = { text: string; [k: string]: any };

type LabelWithConfidence = {
  label: string;
  confidence: number;
  source: 'rule' | 'llm';
};

const normalizeToken = (value: string) => value.replace(/\s+/g, '').toLowerCase();

/**
 * 计算两个字符串的相似度（使用编辑距离的简化版本）
 * 返回 0-1 之间的值，1 表示完全相同
 */
function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1.0;
  if (str1.length === 0 || str2.length === 0) return 0.0;

  // 如果一个是另一个的子串，给予较高相似度
  if (str1.includes(str2) || str2.includes(str1)) {
    const shorter = Math.min(str1.length, str2.length);
    const longer = Math.max(str1.length, str2.length);
    return shorter / longer;
  }

  // 计算最长公共子序列长度
  const lcsLength = longestCommonSubsequence(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);
  return lcsLength / maxLength;
}

/**
 * 计算最长公共子序列长度（简化版，用于相似度计算）
 */
function longestCommonSubsequence(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  return dp[m][n];
}

export function mergeDetections({
  pages,
  ruleHits,
  llmResults,
}: {
  pages: TokenLike[][];
  ruleHits: Array<{
    pageIndex: number;
    text: string;
    labels: SensitiveCategoryId[];
    confidence?: number;
  }>;
  llmResults: {
    results: {
      text: string;
      labels: string[];
      confidence?: number;
      normalizedText?: string;
      pageIndex?: number;
    }[];
  };
}) {
  // 使用 Map<pageIndex, Map<text, Set<LabelWithConfidence>>>
  const byPage: Array<Map<string, Map<string, LabelWithConfidence>>> = pages.map(() => new Map());

  // 规则结果：高置信度，精确页面定位
  for (const h of ruleHits) {
    const map = byPage[h.pageIndex];
    const key = String(h.text).toLowerCase();
    if (!map.has(key)) map.set(key, new Map());
    const labelMap = map.get(key)!;
    for (const l of h.labels) {
      // 规则结果置信度更高（0.9-0.95）
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!labelMap.has(l) || (labelMap.get(l)?.confidence ?? 0) < (h.confidence ?? 0.9)) {
        labelMap.set(l, {
          label: l,
          confidence: h.confidence ?? 0.95,
          source: 'rule',
        });
      }
    }
  }

  // 常见非敏感词过滤列表
  const commonNonSensitiveWords = new Set([
    '个人优势', '工作经历', '项目经历', '教育经历',
    '内容', '业绩', '导播', '摄影师', '剪辑师',
    '本科', '大专', '专业', '管理', '编导',
    '直播', '技术', '副导播', '导演',
    'content', 'experience', 'project', 'education',
  ]);

  // LLM结果：需要匹配到具体页面
  for (const r of llmResults.results) {
    const rawText = r.text.trim();
    if (!rawText) continue;
    const tokenText = rawText.toLowerCase();
    const confidence = r.confidence ?? 0.7;

    // 降低置信度阈值到 0.7，提高召回率
    if (confidence < 0.7) continue;

    // 过滤常见非敏感词
    if (commonNonSensitiveWords.has(tokenText)) continue;

    const normalizedCandidate =
      typeof r.normalizedText === 'string' && r.normalizedText.trim().length > 0
        ? r.normalizedText.trim().toLowerCase()
        : tokenText;
    const canonicalCandidate = normalizeToken(normalizedCandidate);

    const targetPages =
      typeof r.pageIndex === 'number' && r.pageIndex >= 0 && r.pageIndex < pages.length
        ? [r.pageIndex]
        : pages.map((_, idx) => idx);

    // 尝试在每一页中查找匹配的token（要求精确匹配）
    for (const pageIndex of targetPages) {
      const page = pages[pageIndex];
      const map = byPage[pageIndex];

      // 只允许精确匹配，避免误判
      for (const token of page) {
        const tokenOriginal = String(token.text || '').trim();
        if (!tokenOriginal) continue;
        const tokenTextLower = tokenOriginal.toLowerCase();
        const tokenCanonical = normalizeToken(tokenTextLower);

        // 改进匹配逻辑：支持精确匹配和模糊匹配
        const isExactMatch =
          tokenTextLower === normalizedCandidate || tokenCanonical === canonicalCandidate;

        // 模糊匹配：允许部分匹配（至少80%相似度）
        const similarity = calculateSimilarity(tokenTextLower, normalizedCandidate);
        const isFuzzyMatch = similarity >= 0.8;

        if (!isExactMatch && !isFuzzyMatch) {
          continue;
        }

        // 额外验证：对于某些类别，要求token实际包含必要特征
        let isValidLabel = true;
        for (const l of r.labels) {
          if (l === 'email' && !tokenTextLower.includes('@')) {
            isValidLabel = false;
            break;
          }
          if (l === 'phone_number' && !/^1[3-9]\d{9}$/.test(tokenTextLower.replace(/[\s-]/g, ''))) {
            // 如果不是11位手机号，可能是误判（但允许其他格式的phone_number）
            // 这里只验证常见的11位格式
            if (tokenTextLower.replace(/[\s-]/g, '').length !== 11) {
              // 长度不对，跳过（但保留，因为可能有其他格式）
            }
          }
          if (l === 'age' && !tokenTextLower.match(/\d+(?:岁|周岁)/)) {
            isValidLabel = false;
            break;
          }
        }

        if (!isValidLabel) continue;

        const key = tokenTextLower;
        if (!map.has(key)) map.set(key, new Map());
        const labelMap = map.get(key)!;

        for (const l of r.labels) {
          // 再次验证：email必须包含@，age必须包含岁
          if (l === 'email' && !tokenTextLower.includes('@')) continue;
          if (l === 'age' && !tokenTextLower.match(/\d+(?:岁|周岁)/)) continue;

          // 如果规则已命中，优先使用规则；否则使用LLM结果（如果置信度足够）
          const existing = labelMap.get(l);
          if (!existing || existing.source === 'llm') {
            // LLM结果覆盖已有的LLM结果，但不覆盖规则结果
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
            if (!existing || existing.confidence < confidence) {
              labelMap.set(l, {
                label: l,
                confidence,
                source: 'llm',
              });
            }
          }
        }
        break; // 找到匹配后跳出
      }
    }
  }

  // 生成最终矩形：优先使用高置信度标签
  const rectangles = pages.map((page, pageIndex) =>
    page.map((tok) => {
      const key = String(tok.text || '').toLowerCase();
      const labelMap = byPage[pageIndex].get(key);

      if (!labelMap || labelMap.size === 0) {
        return {
          ...tok,
          sensitive: false,
          labels: [],
        };
      }

      // 提取标签（按置信度排序，优先规则）
      const labels = Array.from(labelMap.values())
        .sort((a, b) => {
          // 规则优先于LLM
          if (a.source !== b.source) {
            return a.source === 'rule' ? -1 : 1;
          }
          // 同源按置信度排序
          return b.confidence - a.confidence;
        })
        .map(item => item.label);

      return {
        ...tok,
        sensitive: labels.length > 0,
        labels,
      };
    })
  );

  return rectangles;
}
