/* eslint-disable no-continue */
import { SensitiveCategoryId } from './categories';

export type RuleHit = {
  pageIndex: number;
  text: string;
  labels: SensitiveCategoryId[];
  confidence?: number;
};

type TokenWithPosition = {
  text: string;
  x?: number;
  y?: number;
  [k: string]: any;
};

/**
 * 常见非敏感词列表（用于过滤误判）
 */
const COMMON_NON_SENSITIVE_WORDS = new Set([
  // 中文常见词
  '个人优势', '工作经历', '项目经历', '教育经历',
  '内容', '业绩', '导播', '摄影师', '剪辑师',
  '本科', '大专', '专业', '管理', '编导',
  '直播', '导播', '技术', '副导播', '导演',
  // 英文常见词
  'content', 'experience', 'project', 'education',
]);

/**
 * 聚合同一行的token，形成文本片段
 */
function aggregateTokensByLine(
  page: TokenWithPosition[]
): Array<{ text: string; tokens: TokenWithPosition[]; startIndices: number[] }> {
  const lines: Array<{
    text: string;
    tokens: TokenWithPosition[];
    avgY: number;
    startIndices: number[];
  }> = [];

  for (const token of page) {
    const tokenY = token.y ?? 0;
    const tokenText = String(token.text || '').trim();
    if (!tokenText) continue;

    // 找到同一行的聚合点（Y坐标相近，±10像素范围内）
    let found = false;
    for (const line of lines) {
      if (Math.abs(line.avgY - tokenY) < 10) {
        const currentStartIndex = line.text.length;
        line.text += tokenText;
        line.tokens.push(token);
        line.startIndices.push(currentStartIndex);
        line.avgY = (line.avgY + tokenY) / 2;
        found = true;
        break;
      }
    }

    if (!found) {
      lines.push({ text: tokenText, tokens: [token], avgY: tokenY, startIndices: [0] });
    }
  }

  return lines.map(l => ({ text: l.text, tokens: l.tokens, startIndices: l.startIndices }));
}

/**
 * 在行文本中定位匹配的token索引
 * 只标记实际包含匹配文本的token（匹配的文本必须主要在token范围内）
 */
function findMatchingTokens(
  lineText: string,
  pattern: RegExp,
  startIndices: number[]
): number[] {
  const matches: number[] = [];

  // 创建新的正则实例，避免全局标志的影响
  const regex = new RegExp(pattern.source, pattern.flags);
  let match: RegExpExecArray | null;

  // 查找所有匹配
  while ((match = regex.exec(lineText)) !== null) {
    const matchStart = match.index;
    const matchEnd = matchStart + match[0].length;
    // matchText is assigned but not used - kept for potential future use
    // const matchText = match[0];

    // 找到匹配文本主要所在的token索引（匹配的至少50%在token内）
    for (let i = 0; i < startIndices.length; i++) {
      const tokenStart = startIndices[i];
      const tokenEnd = i < startIndices.length - 1 ? startIndices[i + 1] : lineText.length;

      // 计算匹配文本与token的重叠部分
      const overlapStart = Math.max(tokenStart, matchStart);
      const overlapEnd = Math.min(tokenEnd, matchEnd);

      if (overlapStart < overlapEnd) {
        const overlapLength = overlapEnd - overlapStart;
        const matchLength = matchEnd - matchStart;

        // 要求：匹配的至少50%在token内，且token必须包含匹配文本的关键字符
        // 对于邮箱，必须包含@；对于年龄，必须包含岁
        const overlapRatio = overlapLength / matchLength;

        if (overlapRatio >= 0.5) {
          // 额外验证：检查token文本是否真的包含匹配的关键特征
          const tokenText = lineText.substring(tokenStart, tokenEnd);
          let isValid = true;

          // 对于邮箱，token必须包含@
          if (pattern.source.includes('@')) {
            if (!tokenText.includes('@')) {
              isValid = false;
            }
          }
          // 对于年龄，token必须包含"岁"或"周岁"
          if (pattern.source.includes('岁')) {
            if (!tokenText.match(/\d+(?:岁|周岁)/)) {
              isValid = false;
            }
          }
          // 对于手机号，token必须包含11位数字
          if (pattern.source.includes('1[3-9]')) {
            const cleaned = tokenText.replace(/[\s-]/g, '');
            if (!/1[3-9]\d{9}/.test(cleaned)) {
              isValid = false;
            }
          }

          if (isValid && !matches.includes(i)) {
            matches.push(i);
          }
        }
      }
    }

    // 如果正则没有全局标志，只匹配一次
    if (!regex.global) break;
  }

  return matches;
}

/**
 * 优化的规则检测函数
 */
export function detectByRules(
  pages: TokenWithPosition[][],
  enabled: SensitiveCategoryId[]
): RuleHit[] {
  const hits: RuleHit[] = [];

  // 规则1: 手机号 - 更精确的正则，排除日期格式
  const phoneTest = (s: string): boolean => {
    const cleaned = s.replace(/[\s-]/g, '');
    // 排除明显的日期格式：yyyy-yyyy, yyyy.mm.dd 等
    if (/^\d{4}[.-]\d{1,4}([.-]\d{1,2})?$/.test(s)) return false;
    // 11位中国手机号：1[3-9]开头
    if (/^1[3-9]\d{9}$/.test(cleaned)) return true;
    // 国际格式（但限制长度）
    if (/^\+\d{1,3}[\s-]?\d{7,15}$/.test(cleaned) && cleaned.length >= 10 && cleaned.length <= 17) return true;
    return false;
  };

  const phonePattern = /(?:^|[^0-9])(1[3-9]\d{9})(?:[^0-9]|$)/g;

  // 规则2: 身份证号
  const idNumberTest = (s: string): boolean => {
    const cleaned = s.replace(/[\s-]/g, '');
    return /^(?:\d{15}|\d{17}[0-9Xx])$/.test(cleaned);
  };

  const idNumberPattern = /\b\d{15}(?:\d{2}[0-9Xx])?\b/g;

  // 规则3: 邮箱 - 更宽松的正则
  const emailTest = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(s.trim());

  const emailPattern = /\b[^\s@]+@[^\s@]+\.[^\s@]{2,}\b/gi;

  // 规则4: 银行卡
  const bankCardTest = (s: string): boolean => {
    const cleaned = s.replace(/[\s-]/g, '');
    return /^\d{12,19}$/.test(cleaned);
  };

  const bankCardPattern = /\b\d{12,19}\b/g;

  // 规则5: 护照
  const passportTest = (s: string): boolean => /^(?:[EeKkGgDdSsPpHh]\d{7,8}|[a-zA-Z]\d{7,8})$/.test(s);

  const passportPattern = /\b[EeKkGgDdSsPpHha-zA-Z]\d{7,8}\b/g;

  // 规则6: 年龄 - 必须包含"岁"或"周岁"，且数字在合理范围
  const ageTest = (s: string): boolean => {
    const ageMatch = s.match(/(?:^|[^0-9])(\d{1,3})(?:岁|周岁)/);
    if (!ageMatch) return false;
    const age = parseInt(ageMatch[1], 10);
    return age >= 1 && age <= 120;
  };

  const agePattern = /(?:^|[^0-9])(\d{1,3})(?:岁|周岁)/g;

  // 规则7: 日期 - 增强多种格式识别，排除手机号混淆
  const dateTest = (s: string): boolean => {
    // yyyy-yyyy 格式（年份范围）
    if (/^\d{4}[.-]\d{4}$/.test(s)) return true;
    // yyyy.mm.dd 或 yyyy-mm-dd
    if (/^\d{4}[.-]\d{1,2}[.-]\d{1,2}$/.test(s)) return true;
    // mm/dd/yyyy 或 dd/mm/yyyy
    if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(s)) return true;
    // yyyy.mm 或 yyyy-mm（年月）
    if (/^\d{4}[.-]\d{1,2}$/.test(s)) return true;
    return false;
  };

  const datePattern = /\b\d{4}[.-]\d{1,4}(?:[.-]\d{1,2})?\b/g;

  // 规则8: 性别
  const genderTest = (s: string): boolean => /^(?:男|女|male|female|Male|Female)$/i.test(s.trim());

  const genderPattern = /\b(?:男|女|male|female)\b/gi;

  // 规则9: 姓名 - 改进版：排除职业、学历等常见词
  const nameTest = (s: string): boolean => {
    const trimmed = s.trim();

    // 排除常见非敏感词
    if (COMMON_NON_SENSITIVE_WORDS.has(trimmed.toLowerCase())) return false;

    // 排除单字符
    if (trimmed.length <= 1) return false;

    // 排除包含数字的
    if (/\d/.test(trimmed)) return false;

    // 排除明显非姓名的词（职业、学历等）
    const excludePatterns = [
      /^(?:导播|摄影师|剪辑师|编导|导演|副导播|本科|大专|专业|管理|技术)$/,
      /^(?:content|experience|project|education)$/i,
    ];
    if (excludePatterns.some(p => p.test(trimmed))) return false;

    // 中文姓名：2-4个字
    if (/^[\u4e00-\u9fa5]{2,4}$/.test(trimmed)) return true;
    // 英文姓名：2-20个字母，可能包含空格、点、连字符
    if (/^[A-Za-z][A-Za-z\s.-]{1,19}[A-Za-z]$/.test(trimmed)) return true;
    return false;
  };

  const tests: Partial<Record<SensitiveCategoryId, (s: string) => boolean>> = {
    phone_number: phoneTest,
    id_number: idNumberTest,
    email: emailTest,
    bank_card: bankCardTest,
    passport: passportTest,
    age: ageTest,
    date: dateTest,
    gender: genderTest,
    name: nameTest,
  };

  const patterns: Partial<Record<SensitiveCategoryId, RegExp>> = {
    phone_number: phonePattern,
    id_number: idNumberPattern,
    email: emailPattern,
    bank_card: bankCardPattern,
    passport: passportPattern,
    age: agePattern,
    date: datePattern,
    gender: genderPattern,
  };

  for (let p = 0; p < pages.length; p++) {
    const page = pages[p];

    // 策略1: 按行聚合，但只标记匹配的具体token
    const lineAggregates = aggregateTokensByLine(page);

    for (const line of lineAggregates) {
      const lineText = line.text;

      // 对每个启用的类别，在行文本中查找匹配
      for (const id of enabled) {
        const testFn = tests[id];
        const pattern = patterns[id];

        if (testFn && pattern && testFn(lineText)) {
          // 使用正则定位匹配的具体位置
          const matchingTokenIndices = findMatchingTokens(lineText, pattern, line.startIndices);

          // 只给匹配的token打标签
          for (const tokenIdx of matchingTokenIndices) {
            if (tokenIdx >= 0 && tokenIdx < line.tokens.length) {
              const token = line.tokens[tokenIdx];
              const tokenText = String(token.text || '').trim();

              // 跳过常见非敏感词
              if (COMMON_NON_SENSITIVE_WORDS.has(tokenText.toLowerCase())) continue;

              // 检查是否已存在相同标签
              const existingHit = hits.find(
                h => h.pageIndex === p &&
                h.text === tokenText &&
                h.labels.includes(id)
              );

              // 额外验证：确保token确实包含该类别所需的特征
              let isValidLabel = true;
              if (id === 'email' && !tokenText.includes('@')) {
                isValidLabel = false;
              }
              if (id === 'age' && !tokenText.match(/\d+(?:岁|周岁)/)) {
                isValidLabel = false;
              }
              if (id === 'phone_number') {
                const cleaned = tokenText.replace(/[\s-]/g, '');
                if (!/^1[3-9]\d{9}$/.test(cleaned) && !/^\+\d{1,3}[\s-]?\d{7,15}$/.test(cleaned)) {
                  isValidLabel = false;
                }
              }

              if (isValidLabel && !existingHit) {
                hits.push({
                  pageIndex: p,
                  text: tokenText,
                  labels: [id],
                  confidence: 0.95,
                });
              }
            }
          }
        }
      }
    }

    // 策略2: 对单个token进行精确检测（作为补充）
    // 改进：支持在token中查找部分匹配（处理包含多个信息的token）
    for (const token of page) {
      const tokenText = String(token.text || '').trim();

      // 跳过单字符（除非是特殊符号如@）
      if (tokenText.length <= 1 && !tokenText.includes('@')) continue;

      // 跳过常见非敏感词
      if (COMMON_NON_SENSITIVE_WORDS.has(tokenText.toLowerCase())) continue;

      const labels: SensitiveCategoryId[] = [];
      for (const id of enabled) {
        const testFn = tests[id];
        const pattern = patterns[id];

        // 先尝试完全匹配
        let isMatch = testFn && testFn(tokenText);

        // 如果完全匹配失败，尝试在token中查找部分匹配
        if (!isMatch && pattern) {
          // 对于性别，使用模式匹配（不要求完全匹配）
          if (id === 'gender') {
            const genderMatch = tokenText.match(/\b(?:男|女|male|female)\b/i);
            isMatch = !!genderMatch;
          } else if (id === 'phone_number') {
          // 对于手机号，在token中查找11位手机号
            const phoneMatch = tokenText.match(/(?:^|[^0-9])(1[3-9]\d{9})(?:[^0-9]|$)/);
            if (phoneMatch) {
              const cleaned = phoneMatch[1].replace(/[\s-]/g, '');
              isMatch = /^1[3-9]\d{9}$/.test(cleaned);
            }
          } else {
          // 对于其他类型，使用模式匹配
            const regex = new RegExp(pattern.source, pattern.flags);
            isMatch = regex.test(tokenText);
          }
        }

        if (isMatch) {
          // 额外验证：确保匹配是合理的
          // email必须包含@
          if (id === 'email' && !tokenText.includes('@')) continue;
          // age必须包含"岁"或"周岁"
          if (id === 'age' && !tokenText.match(/\d+(?:岁|周岁)/)) continue;
          // phone_number验证
          if (id === 'phone_number') {
            const cleaned = tokenText.replace(/[\s-]/g, '');
            // 检查是否包含11位中国手机号
            const phoneMatch = tokenText.match(/(?:^|[^0-9])(1[3-9]\d{9})(?:[^0-9]|$)/);
            if (phoneMatch) {
              const phoneCleaned = phoneMatch[1].replace(/[\s-]/g, '');
              if (!/^1[3-9]\d{9}$/.test(phoneCleaned)) {
                // 如果不是11位中国手机号，再检查是否是国际格式
                if (!/^\+\d{1,3}[\s-]?\d{7,15}$/.test(cleaned) || cleaned.length < 10 || cleaned.length > 17) {
                  continue;
                }
              }
            } else {
              // 如果没有匹配到手机号模式，跳过
              continue;
            }
          }
          // gender验证：确保匹配到的是性别词
          if (id === 'gender') {
            const genderMatch = tokenText.match(/\b(?:男|女|male|female)\b/i);
            if (!genderMatch) continue;
          }

          // 检查是否已在行聚合中命中（避免重复）
          const alreadyHit = hits.some(
            h => h.pageIndex === p &&
            h.text === tokenText &&
            h.labels.includes(id)
          );
          if (!alreadyHit) {
            labels.push(id);
          }
        }
      }

      if (labels.length > 0) {
        hits.push({
          pageIndex: p,
          text: tokenText,
          labels,
          confidence: 0.9,
        });
      }
    }
  }

  return hits;
}
