import OpenAI from 'openai';
import { z } from 'zod';

import { SensitiveCategoryId, getDefaultSensitiveCategories } from './categories';

const LLM_OUTPUT_SCHEMA = z.object({
  results: z
    .array(
      z.object({
        text: z.string(),
        labels: z.array(z.string()),
        confidence: z.number().min(0).max(1).optional(),
        normalizedText: z.string().optional(),
        pageIndex: z.number().int().min(0).optional(),
      })
    )
    .default([]),
});

type LlmResult = z.infer<typeof LLM_OUTPUT_SCHEMA>;

export type LlmDetectionResult = {
  results: LlmResult['results'];
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
};

/**
 * 文档理解结果（第一阶段）
 */
const DOCUMENT_UNDERSTANDING_SCHEMA = z.object({
  documentType: z.string().describe('文档类型，如：简历、合同、发票、银行账单、身份证、护照等'),
  documentSummary: z.string().optional().describe('文档简要摘要'),
  likelySensitiveInfo: z
    .array(
      z.object({
        category: z.string().describe('敏感信息类别ID'),
        description: z.string().describe('可能出现的敏感信息描述'),
        priority: z.enum(['high', 'medium', 'low']).describe('优先级'),
      })
    )
    .describe('可能涉及的敏感信息列表'),
  specialNotes: z.string().optional().describe('特殊注意事项，如格式特点、常见位置等'),
});

type DocumentUnderstanding = z.infer<typeof DOCUMENT_UNDERSTANDING_SCHEMA>;

export type DocumentUnderstandingResult = {
  understanding: DocumentUnderstanding | null;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
};

/**
 * 构建结构化的类别定义和示例
 */
function buildCategoryDefinitions(
  enabled: SensitiveCategoryId[],
  customCategories: string[]
): string {
  const categories = getDefaultSensitiveCategories();
  const definitions: string[] = [];

  for (const id of enabled) {
    const cat = categories.find(c => c.id === id);
    // eslint-disable-next-line no-continue
    if (!cat) continue;

    let def = `- ${cat.displayName} (${id}): `;
    switch (id) {
      case 'name':
        def += 'Person names (e.g., "张三", "John Smith"). Exclude common words or titles.';
        break;
      case 'phone_number':
        def += 'Phone numbers (11-digit Chinese mobile: 1[3-9]XXXXXXXXX, or international format). EXCLUDE date ranges like "2021-2023" or "2017.07-2022.06".';
        break;
      case 'age':
        def += 'Age values (e.g., "26岁", "30周岁"). Must include age indicators (岁/周岁) or appear near "年龄" keyword. EXCLUDE single digits like "2" or "6" without context.';
        break;
      case 'gender':
        def += 'Gender values: "男", "女", "male", "female".';
        break;
      case 'id_number':
        def += 'Chinese ID numbers (15 or 18 digits, may end with X).';
        break;
      case 'email':
        def += 'Email addresses (format: user@domain.com, e.g., "user@example.com").';
        break;
      case 'address':
        def += 'Physical addresses (street, city, postal codes).';
        break;
      case 'date':
        def += 'Dates in various formats: "2021-2023", "2021.07-2022.06", "2023/10/15", "2017-2020".';
        break;
      case 'bank_card':
        def += 'Bank card numbers (12-19 digits).';
        break;
      case 'passport':
        def += 'Passport numbers (e.g., "E12345678", "G87654321").';
        break;
      default:
        def += 'Custom category.';
    }
    definitions.push(def);
  }

  if (customCategories.length > 0) {
    definitions.push(`- Custom categories: ${customCategories.join(', ')}. Extract these based on user-defined meanings.`);
  }

  return definitions.join('\n');
}

/**
 * 按页组织token，保留上下文
 */
function organizeTokensWithContext(
  pages: Array<Array<{ text: string; [k: string]: any }>>,
  ruleHits: Array<{ text: string; labels: string[]; pageIndex?: number }>,
  options?: {
    maxTokensPerChunk?: number;
    maxContextLength?: number;
    maxRuleMatchesPerChunk?: number;
  }
): Array<{
  pageIndex: number;
  chunkIndex: number;
  tokens: string[];
  context: string;
  ruleMatches: string[];
}> {
  const maxTokensPerChunk = options?.maxTokensPerChunk ?? 80;
  const maxContextLength = options?.maxContextLength ?? 600;
  const maxRuleMatchesPerChunk = options?.maxRuleMatchesPerChunk ?? 5;

  const organized: Array<{
    pageIndex: number;
    chunkIndex: number;
    tokens: string[];
    context: string;
    ruleMatches: string[];
  }> = [];

  const ruleHitsMap = new Map<number, Map<string, string[]>>();
  for (const hit of ruleHits) {
    const pageKey = hit.pageIndex ?? 0;
    const pageMap = ruleHitsMap.get(pageKey) ?? new Map<string, string[]>();
    pageMap.set(hit.text.toLowerCase(), hit.labels);
    ruleHitsMap.set(pageKey, pageMap);
  }

  for (let p = 0; p < pages.length; p++) {
    const page = pages[p];
    const pageRuleMap = ruleHitsMap.get(p) ?? new Map<string, string[]>();
    let chunkTokens: string[] = [];
    let chunkContexts: string[] = [];
    const chunkRuleMatches: string[] = [];
    let chunkIndex = 0;

    const flushChunk = () => {
      if (chunkTokens.length === 0) return;
      organized.push({
        pageIndex: p,
        chunkIndex,
        tokens: chunkTokens,
        context: chunkContexts.join(' | ').slice(0, maxContextLength),
        ruleMatches: chunkRuleMatches.slice(0, maxRuleMatchesPerChunk),
      });
      chunkTokens = [];
      chunkContexts = [];
      chunkRuleMatches.splice(0, chunkRuleMatches.length);
      chunkIndex += 1;
    };

    for (let i = 0; i < page.length; i++) {
      const rawToken = String(page[i]?.text || '').trim();
      // eslint-disable-next-line no-continue
      if (!rawToken) continue;
      const tokenLower = rawToken.toLowerCase();

      chunkTokens.push(rawToken);

      const prevTokens = page.slice(Math.max(0, i - 2), i).map(t => String(t.text || '').trim()).filter(Boolean);
      const nextTokens = page.slice(i + 1, Math.min(page.length, i + 3)).map(t => String(t.text || '').trim()).filter(Boolean);
      const contextSnippet = [...prevTokens, rawToken, ...nextTokens].join(' ');
      if (contextSnippet) {
        chunkContexts.push(contextSnippet);
      }

      if (pageRuleMap.has(tokenLower)) {
        const labelText = `${rawToken} → [${(pageRuleMap.get(tokenLower) ?? []).join(',')}]`;
        if (!chunkRuleMatches.includes(labelText)) {
          chunkRuleMatches.push(labelText);
        }
      }

      if (chunkTokens.length >= maxTokensPerChunk) {
        flushChunk();
      }
    }

    flushChunk();
  }

  return organized;
}

/**
 * 第一阶段：文档理解
 * 分析文档类型和可能涉及的敏感信息，为后续精准检测提供指导
 * 使用摘要内容而非完整文档，控制成本
 */
export async function understandDocument({
  pages,
  enabled,
  customCategories,
  model,
  mock = false,
}: {
  pages: { text: string }[][];
  enabled: SensitiveCategoryId[];
  customCategories: string[];
  model: string;
  mock?: boolean;
}): Promise<DocumentUnderstandingResult> {
  if (mock) {
    return { understanding: null, usage: undefined };
  }

  // 检查是否启用文档理解（可通过环境变量控制）
  const enableDocumentUnderstanding =
    process.env.ENABLE_DOCUMENT_UNDERSTANDING !== 'false';

  if (!enableDocumentUnderstanding) {
    return { understanding: null, usage: undefined };
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });

  // 生成文档摘要：每页取前N行，控制输入长度
  const maxLinesPerPage = 10; // 每页最多取10行
  const maxPages = 5; // 最多分析前5页
  const summaryLines: string[] = [];

  for (let p = 0; p < Math.min(pages.length, maxPages); p++) {
    const page = pages[p];
    const pageLines: string[] = [];
    let lineText = '';

    for (let i = 0; i < Math.min(page.length, maxLinesPerPage * 3); i++) {
      const token = page[i];
      const text = String(token.text || '').trim();
      if (!text) {
        // eslint-disable-next-line no-continue
        continue;
      }

      lineText += `${text} `;
      // 每3个token或遇到换行符，视为一行
      if ((i + 1) % 3 === 0 || text.includes('\n')) {
        const trimmed = lineText.trim();
        if (trimmed && pageLines.length < maxLinesPerPage) {
          pageLines.push(trimmed);
        }
        lineText = '';
      }
    }

    if (lineText.trim() && pageLines.length < maxLinesPerPage) {
      pageLines.push(lineText.trim());
    }

    if (pageLines.length > 0) {
      summaryLines.push(`Page ${p + 1}: ${pageLines.join(' | ')}`);
    }
  }

  const documentSummary = summaryLines.join('\n');

  // 如果摘要太短，跳过文档理解
  if (documentSummary.length < 50) {
    return { understanding: null, usage: undefined };
  }

  const categoryDefinitions = buildCategoryDefinitions(enabled, customCategories);

  const prompt = `You are a document analysis assistant. Analyze the document summary below and identify:
1. Document type (e.g., resume, contract, invoice, bank statement, ID card, passport, etc.)
2. Likely sensitive information categories that may appear
3. Special characteristics or patterns to watch for

## Document Summary
${documentSummary}

## Available Categories
${categoryDefinitions}

## Output Format
Return a JSON object with:
{
  "documentType": "文档类型",
  "documentSummary": "简要摘要（可选）",
  "likelySensitiveInfo": [
    {
      "category": "category_id",
      "description": "可能出现的敏感信息描述",
      "priority": "high|medium|low"
    }
  ],
  "specialNotes": "特殊注意事项（可选）"
}

Focus on identifying which categories are MOST LIKELY to appear in this document type.`;

  try {
    const response = await openai.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 500, // 文档理解不需要太长输出
    });

    const usageData = response.usage
      ? {
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          promptTokens: response.usage.prompt_tokens ?? 0,
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          completionTokens: response.usage.completion_tokens ?? 0,
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          totalTokens: response.usage.total_tokens ?? 0,
        }
      : undefined;

    const content = response.choices[0]?.message?.content ?? '{}';
    let parsed: unknown;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(content);
    } catch {
      parsed = {};
    }

    const result = DOCUMENT_UNDERSTANDING_SCHEMA.safeParse(parsed);
    if (!result.success) {
      return { understanding: null, usage: usageData };
    }

    return { understanding: result.data, usage: usageData };
  } catch (error) {
    // 文档理解失败不影响主流程，返回空结果
    console.error('[understandDocument] Error:', error);
    return { understanding: null, usage: undefined };
  }
}

export async function detectByLLM({
  pages,
  enabled,
  customCategories,
  model,
  mock = false,
  ruleHits = [],
  documentUnderstanding = null,
}: {
  pages: { text: string }[][];
  enabled: SensitiveCategoryId[];
  customCategories: string[];
  model: string;
  mock?: boolean;
  ruleHits?: Array<{ text: string; labels: string[]; pageIndex?: number }>;
  documentUnderstanding?: DocumentUnderstanding | null;
}): Promise<LlmDetectionResult> {
  if (mock) {
    return { results: [], usage: undefined };
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });

  // 组织token，保留上下文和规则结果
  // 增加分块大小以提高上下文连贯性，同时确保覆盖所有内容
  const organized = organizeTokensWithContext(pages, ruleHits, {
    maxTokensPerChunk: 100, // 从 80 增加到 100，提高上下文连贯性
    maxContextLength: 800, // 从 600 增加到 800，提供更多上下文
    maxRuleMatchesPerChunk: 8, // 从 5 增加到 8，包含更多规则匹配信息
  });

  // 构建结构化的prompt
  const categoryDefinitions = buildCategoryDefinitions(enabled, customCategories);
  const chunkDescriptions = organized
    .map(
      (chunk) => `
Page ${chunk.pageIndex + 1}, Chunk ${chunk.chunkIndex + 1}:
Tokens (${chunk.tokens.length}): ${chunk.tokens.join(', ')}
Context snippets: ${chunk.context}
Already detected by rules: ${chunk.ruleMatches.length > 0 ? chunk.ruleMatches.join('; ') : 'none'}
`
    )
    .join('\n');

  // 构建文档理解提示（如果可用）
  const understandingContext = documentUnderstanding
    ? `
## Document Context (First-Pass Analysis)
Document Type: ${documentUnderstanding.documentType}
${documentUnderstanding.documentSummary ? `Summary: ${documentUnderstanding.documentSummary}` : ''}
${documentUnderstanding.likelySensitiveInfo.length > 0
  ? `Likely Sensitive Information:\n${documentUnderstanding.likelySensitiveInfo
      .map(
        (info) =>
          `- ${info.category} (${info.priority} priority): ${info.description}`
      )
      .join('\n')}`
  : ''}
${documentUnderstanding.specialNotes ? `Special Notes: ${documentUnderstanding.specialNotes}` : ''}

Based on the document type analysis above, pay special attention to the high-priority categories.
`
    : '';

  const prompt = `You are a precision information extraction model. Extract sensitive information based on user-selected categories.

## Task
Analyze OCR tokens and identify ALL sensitive information matching the categories below. Be thorough and comprehensive.
${understandingContext}
## Categories to Extract
${categoryDefinitions}

## Important Rules
1. EXCLUDE date ranges (e.g., "2021-2023", "2017.07-2022.06") from phone_number detection.
2. EXCLUDE single digits (e.g., "2", "6") from age detection unless they appear with "岁" or near "年龄".
3. EXCLUDE common non-sensitive words: "个人优势", "工作经历", "项目经历", "教育经历", "内容", "业绩", "导播", "摄影师", "剪辑师", "本科", "大专", "专业", "管理", "编导", "直播", "技术", "副导播", "导演", and similar job titles or education terms.
4. EXCLUDE job titles, education levels, and common section headers from name detection.
5. Balance accuracy and recall. Mark items you are reasonably confident about (confidence >= 0.7). When in doubt, include it with appropriate confidence score.
6. Rule-based detections have already been made for: ${ruleHits.length > 0 ? ruleHits.map(h => `${h.text}(${h.labels.join(',')})`).slice(0, 5).join(', ') : 'none'}. Focus on items NOT already detected by rules, but also verify if rules missed any obvious matches.
7. Treat each chunk independently to ensure long documents are fully covered. Check EVERY token carefully.
8. For names: Look for Chinese names (2-4 characters), English names (2-4 words), or names with common patterns.
9. For addresses: Look for street names, building numbers, city names, postal codes, or location indicators.
10. For custom categories: Be especially attentive to user-defined categories and match them comprehensively.

## OCR Tokens (by page with context)
${chunkDescriptions}

## Output Format
Return a JSON array with the following structure:
{
  "results": [
    {
      "text": "<exact token text>",
      "normalizedText": "<lower-case token without extra spaces>",
      "pageIndex": <0-based page index>,
      "labels": ["<category_id>"],
      "confidence": 0.0-1.0
    }
  ]
}

## Instructions
- Return ALL tokens that match the enabled categories, even if confidence is moderate (>= 0.7).
- Use confidence scores: 0.9+ for high confidence (very certain), 0.7-0.9 for medium (reasonably certain), 0.6-0.7 for low (uncertain but possible).
- "text" should match the OCR token as closely as possible. If token is split across multiple OCR results, use the most complete version.
- "normalizedText" should be a simplified version (trimmed & lower-case, remove extra spaces) to help downstream fuzzy matching.
- "pageIndex" is mandatory and should reflect the page containing the token (0-based).
- DO NOT skip items just because rules might have detected them - verify and include if you find them.
- Focus on items that rules might miss (names, addresses, custom categories, partial matches).
- Be comprehensive: it's better to include a few false positives than to miss true positives.
- Return empty array ONLY if you are certain no sensitive information exists in this chunk.

Output ONLY valid JSON, no extra text.`;

  const response = await openai.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2, // 稍微提高温度以增加多样性，但仍保持较高确定性
    max_tokens: 3000, // 增加最大 token 数以支持更长的输出
  });

  const usageData = response.usage
    ? {
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        promptTokens: response.usage.prompt_tokens ?? 0,
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        completionTokens: response.usage.completion_tokens ?? 0,
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        totalTokens: response.usage.total_tokens ?? 0,
      }
    : undefined;

  const content = response.choices[0]?.message?.content ?? '{}';
  let parsed: unknown;
  try {
    // 尝试提取JSON（可能包含markdown代码块）
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(content);
  } catch {
    parsed = {};
  }

  const result = LLM_OUTPUT_SCHEMA.safeParse(parsed);
  if (!result.success) {
    return { results: [], usage: usageData };
  }
  return { results: result.data.results, usage: usageData };
}
