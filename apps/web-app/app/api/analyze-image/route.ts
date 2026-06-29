import { CONFIG } from '@/config';
import { sendDiscordAlert } from '@/lib/discord/send-discord-notification';
import { deleteGoogleCloudStoragePath } from '@/lib/google/delete-google-cloud-storage-file';
import { ocrDetectText } from '@/lib/google/ocr-detect-text';
import { aliyunOCRDetectText } from '@/lib/google/aliyun-ocr';
import { uploadToAliyunOSS } from '@/lib/google/aliyun-oss';
import { v4 as uuidv4 } from 'uuid';
import { uploadToGoogleCloudStorage } from '@/lib/google/upload-to-google-cloud-storage';
import { supabaseServerClient } from '@/lib/supabase/server';
import { supabaseServiceRoleClient } from '@/lib/supabase/service-role';
import { AiModel } from '@pdfredact/shared-types/ai-model';
import { DocumentInsert } from '@pdfredact/shared-types/database';
import { DeviceInfo } from '@pdfredact/shared-types/device-info';
import { createApiResponse } from '@/utils/api-response';
import { logApiError, LogDomain } from '@/utils/logger';
import { SupabaseClient } from '@supabase/supabase-js';
import { geolocation, ipAddress } from '@vercel/functions';
import { isNil } from 'lodash';
import { UAParser } from 'ua-parser-js';
import { z } from 'zod';
import { PDFDocument } from 'pdf-lib';
import sizeOf from 'image-size';
import { detectByRules } from '@/lib/ai/rules';
import { detectByLLM, LlmDetectionResult } from '@/lib/ai/llm';
import { mergeDetections, TokenLike } from '@/lib/ai/postprocess';
import {
  getDefaultSensitiveCategories,
  normalizeSelectedCategories,
  SensitiveCategoryId,
} from '@/lib/ai/categories';
import { validatePageQuota } from './utils/validate-page-quota';

export const runtime = 'nodejs';

const AI_MODEL: AiModel = 'gpt-4o';
const DOMAIN: LogDomain = 'api-analyze-image';

const INPUT_SCHEMA = z.object({
  imageUrl: z.string().url(),
  selectedCategories: z.array(z.string()).optional(),
  customCategories: z.array(z.string()).optional(),
});

type TokenCostResponse = {
  inputTokenCost: number;
  outputTokenCost: number;
  totalTokenCost: number;
  inputTokenCostDisplay: string;
  outputTokenCostDisplay: string;
  totalTokenCostDisplay: string;
};

export const estimatedTokenCost = ({
  inputTokens,
  outputTokens,
  model,
  fixedDecimal = 8,
}: {
  inputTokens: number;
  outputTokens: number;
  model: AiModel;
  fixedDecimal?: number;
}): TokenCostResponse => {
  if (model === 'gpt-4o') {
    // $2.50 / 1M input tokens
    // $10.00 / 1M output tokens
    const inputTokenCost = (inputTokens / 1_000_000) * 2.5;
    const outputTokenCost = (outputTokens / 1_000_000) * 10;
    const totalTokenCost = inputTokenCost + outputTokenCost;
    const inputTokenCostDisplay = `$${Number(inputTokenCost).toFixed(fixedDecimal)}`;
    const outputTokenCostDisplay = `$${Number(outputTokenCost).toFixed(fixedDecimal)}`;
    const totalTokenCostDisplay = `$${Number(totalTokenCost).toFixed(fixedDecimal)}`;
    return {
      inputTokenCost,
      outputTokenCost,
      totalTokenCost,
      inputTokenCostDisplay,
      outputTokenCostDisplay,
      totalTokenCostDisplay,
    };
  }

  // if (model === 'gpt-4o-mini') {
  // $0.150 / 1M input tokens
  // $0.600 / 1M output tokens
  const inputTokenCost = (inputTokens / 1_000_000) * 0.15;
  const outputTokenCost = (outputTokens / 1_000_000) * 0.6;
  const totalTokenCost = inputTokenCost + outputTokenCost;
  const inputTokenCostDisplay = `$${Number(inputTokenCost).toFixed(fixedDecimal)}`;
  const outputTokenCostDisplay = `$${Number(outputTokenCost).toFixed(fixedDecimal)}`;
  const totalTokenCostDisplay = `$${Number(totalTokenCost).toFixed(fixedDecimal)}`;
  return {
    inputTokenCost,
    outputTokenCost,
    totalTokenCost,
    inputTokenCostDisplay,
    outputTokenCostDisplay,
    totalTokenCostDisplay,
  };
  // }
};

const buildCategoryAliasMap = () => {
  const defaults = getDefaultSensitiveCategories();
  const aliasMap = new Map<string, SensitiveCategoryId>();
  for (const cat of defaults) {
    aliasMap.set(cat.id.toLowerCase(), cat.id);
    for (const alias of cat.aliases) {
      aliasMap.set(alias.toLowerCase(), cat.id);
    }
  }
  return aliasMap;
};

const normalizeDetectedLabel = (
  label: string,
  aliasMap: Map<string, SensitiveCategoryId>,
  customLabelMap: Map<string, string>
): string | null => {
  const clean = label.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();

  if (aliasMap.has(lower)) {
    return aliasMap.get(lower)!;
  }

  if (lower.startsWith('custom:')) {
    const value = clean.slice(clean.indexOf(':') + 1).trim();
    if (!value) return null;
    const mapped = customLabelMap.get(value.toLowerCase());
    return mapped ?? value;
  }

  if (customLabelMap.has(lower)) {
    return customLabelMap.get(lower)!;
  }

  return null;
};

const normalizeOcrPages = (pages: any[][]): TokenLike[][] =>
  pages.map((page) =>
    page.map((token) => ({
      ...token,
      text: String(token?.text ?? ''),
    }))
  );

const runSensitiveDetection = async ({
  pages,
  categoryIds,
  customCategories,
}: {
  pages: TokenLike[][];
  categoryIds: SensitiveCategoryId[];
  customCategories: string[];
}) => {
  const aliasMap = buildCategoryAliasMap();
  const customLabelMap = new Map(customCategories.map((c) => [c.toLowerCase(), c]));

  const enabledRuleCategories = categoryIds.filter((id) => id !== 'custom');
  const ruleHits = detectByRules(pages, enabledRuleCategories);

  // 第一阶段：文档理解（可选，通过环境变量控制）
  const { understandDocument } = await import('@/lib/ai/llm');
  const documentUnderstanding = await understandDocument({
    pages,
    enabled: categoryIds,
    customCategories,
    model: AI_MODEL,
  });

  if (process.env.NODE_ENV !== 'production' && documentUnderstanding.understanding) {
    console.log('[runSensitiveDetection] Document understanding:', {
      type: documentUnderstanding.understanding.documentType,
      likelySensitiveInfo: documentUnderstanding.understanding.likelySensitiveInfo,
    });
  }

  // 第二阶段：精准检测（结合文档理解结果）
  const llmDetection = await detectByLLM({
    pages,
    enabled: categoryIds,
    customCategories,
    model: AI_MODEL,
    ruleHits,
    documentUnderstanding: documentUnderstanding.understanding,
  });

  const normalizedLlMResults: LlmDetectionResult = {
    results: llmDetection.results.map((item) => ({
      ...item,
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      labels: (item.labels ?? [])
        .map((label) => normalizeDetectedLabel(label, aliasMap, customLabelMap))
        .filter((label): label is string => Boolean(label)),
    })),
    // 合并文档理解和检测阶段的 token 使用量
    usage: (() => {
      const detectionUsage = llmDetection.usage;
      const understandingUsage = documentUnderstanding.usage;
      if (!detectionUsage && !understandingUsage) return undefined;
      if (!understandingUsage) return detectionUsage;
      if (!detectionUsage) return understandingUsage;
      return {
        promptTokens: detectionUsage.promptTokens + understandingUsage.promptTokens,
        completionTokens: detectionUsage.completionTokens + understandingUsage.completionTokens,
        totalTokens: detectionUsage.totalTokens + understandingUsage.totalTokens,
      };
    })(),
  };

  const merged = mergeDetections({
    pages,
    ruleHits,
    llmResults: normalizedLlMResults,
  });

  const allowedRuleLabels = new Set(enabledRuleCategories);
  const allowedCustomLabels = new Set(customCategories.map((c) => c.toLowerCase()));

  if (process.env.NODE_ENV !== 'production') {
    console.log('[runSensitiveDetection] merged sample', merged.slice(0, 1).flat().slice(0, 5));
    console.log('[runSensitiveDetection] allowedRuleLabels', Array.from(allowedRuleLabels));
  }

  const rectangles = merged.map((page) =>
    page.map((rect) => {
      const originalLabels = rect.labels;
      const labels = Array.from(
        new Set(
          originalLabels
            .map((label) => {
              if (allowedRuleLabels.has(label as SensitiveCategoryId)) {
                return label;
              }
              const lower = label.toLowerCase();
              if (allowedCustomLabels.has(lower)) {
                return customLabelMap.get(lower) ?? label;
              }
              return null;
            })
            .filter((label): label is string => Boolean(label))
        )
      );

      // 调试：如果过滤后labels减少，记录日志
      if (process.env.NODE_ENV !== 'production' && originalLabels.length > labels.length) {
        const filteredOut = originalLabels.filter((l) => !labels.includes(l));
        if (filteredOut.length > 0) {
          const textPreview = rect.text ? rect.text.slice(0, 30) : '';
          console.log(
            `[runSensitiveDetection] Filtered out labels for "${textPreview}":`,
            filteredOut,
            'allowed:',
            Array.from(allowedRuleLabels)
          );
        }
      }

      return {
        ...rect,
        text: rect.text || '',
        labels,
        sensitive: labels.length > 0,
        source: 'server' as const,
      };
    })
  );

  return {
    rectangles,
    usage: normalizedLlMResults.usage, // 包含文档理解和检测的总消耗
  };
};

const getDocumentTypeFromDataUrl = (dataUrl: string): string | null => {
  // Check if it's a valid data URL
  if (!dataUrl.startsWith('data:')) return null;

  try {
    // Extract the MIME type portion (e.g. "image/jpeg")
    const mimeMatch = dataUrl.match(/^data:([^;,]+)/);
    if (!mimeMatch) return null;

    // Get the file extension from the MIME type
    const mimeType = mimeMatch[1].toLowerCase();
    const typeMatch = mimeType.split('/')[1];

    return typeMatch;
  } catch {
    return null;
  }
};

const contentTypeIsPdf = (t: string) => t === 'pdf' || t === 'application/pdf' || t.endsWith('/pdf');

const resolveIpAddress = (request: Request): string | undefined => {
  let vercelIp: string | undefined;
  try {
    vercelIp = ipAddress(request) ?? undefined;
  } catch {
    // ignore, fall back to headers/local defaults
  }
  if (vercelIp) {
    return vercelIp;
  }

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }

  // 在本地或非 Vercel 运行时，允许退回到回环地址，避免因为缺少 IP 而阻塞流程
  if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
    return '127.0.0.1';
  }

  return undefined;
};

/**
 * 从base64数据中提取图片或PDF的真实尺寸
 * 这个尺寸将用于阿里云OCR的坐标归一化，确保与前端PDF渲染的尺寸一致
 * 注意：此函数当前未使用，保留供将来使用
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const extractImageDimensions = async (
  base64Image: string,
  documentType: string
): Promise<{ width: number; height: number } | null> => {
  try {
    const cleaned = base64Image.includes('data:')
      ? base64Image.replace(/^data:.*?;base64,/, '')
      : base64Image;
    const buffer = Buffer.from(cleaned, 'base64');

    // 如果是PDF，使用pdf-lib提取第一页尺寸
    if (contentTypeIsPdf(documentType)) {
      const pdfDoc = await PDFDocument.load(new Uint8Array(buffer));
      const pages = pdfDoc.getPages();
      if (pages.length > 0) {
        const firstPage = pages[0];
        const { width, height } = firstPage.getSize();
        return { width, height };
      }
    } else {
      // 如果是图片，使用image-size提取尺寸
      const dimensions = sizeOf(new Uint8Array(buffer));
      if (dimensions.width && dimensions.height) {
        return { width: dimensions.width, height: dimensions.height };
      }
    }
    return null;
  } catch (error) {
    console.error('Error extracting image dimensions:', error);
    return null;
  }
};

const insertDbRecord = async ({
  supabase,
  document,
  request,
  deviceInfo,
  userId,
}: {
  supabase: SupabaseClient;
  document: Omit<DocumentInsert, 'device_info' | 'ai_model'>;
  request: Request;
  deviceInfo: DeviceInfo;
  userId: string | undefined;
}) => {
  const { error: insertError } = await supabase.from('documents').insert({
    ...document,
    user_id: userId,
    ai_model: AI_MODEL,
    device_info: deviceInfo,
  });
  if (insertError) {
    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'Error inserting record into db',
      deviceInfo,
      variant: 'error',
    });
    logApiError({
      domain: DOMAIN,
      message: 'Error inserting record into db',
      error: insertError,
      request,
    });
  }
};

const logDetectionSummary = ({
  stage,
  requestedCategories,
  effectiveCategoryIds,
  customCategories,
  rectangles,
}: {
  stage: 'china' | 'global';
  requestedCategories: string[] | undefined;
  effectiveCategoryIds: SensitiveCategoryId[];
  customCategories: string[];
  rectangles: Array<Array<{ labels?: string[]; sensitive?: boolean }>>;
}) => {
  const sensitiveCounts: Record<string, number> = {};
  let total = 0;

  for (const page of rectangles) {
    for (const rect of page) {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!rect || !rect.sensitive) {
        // eslint-disable-next-line no-continue
        continue;
      }
      total++;
      if (rect.labels) {
        for (const label of rect.labels) {
        sensitiveCounts[label] = (sensitiveCounts[label] ?? 0) + 1;
        }
      }
    }
  }

  console.log('[analyze-image] detection summary', {
    stage,
    requestedCategories,
    effectiveCategoryIds,
    customCategories,
    totalSensitive: total,
    countsByLabel: sensitiveCounts,
  });
};

export async function POST(request: Request) {
  const supabaseServer = await supabaseServerClient();
  const supabaseServiceRole = supabaseServiceRoleClient();
  const { data: userData } = await supabaseServer.auth.getUser();

  if (!userData.user) {
    return createApiResponse({
      code: '401-unauthorized',
      publicFacingMessage: '请先登录后再使用工作区功能。',
    });
  }
  const userId = userData.user.id;

  const userAgent = request.headers.get('user-agent') || '';
  const ua = new UAParser(userAgent);
  const deviceInfo: DeviceInfo = {
    ...ua.getResult(),
    geolocation: geolocation(request),
    ipAddress: resolveIpAddress(request),
  };

  if (isNil(deviceInfo.ipAddress)) {
    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'IP address missing',
      deviceInfo,
      variant: 'error',
    });
    return createApiResponse({
      code: '400-bad-request',
      publicFacingMessage: 'IP address missing.',
    });
  }

  try {
    const body = await request.json();
    const inputResult = INPUT_SCHEMA.safeParse(body);
    if (!inputResult.success) {
      logApiError({
        domain: DOMAIN,
        message: 'Invalid input',
        error: inputResult.error,
        request,
      });
      return createApiResponse({
        code: '400-bad-request',
      });
    }
    const {
      imageUrl: base64Image,
      selectedCategories: requestedCategories,
      customCategories: requestedCustomCategories,
    } = inputResult.data;

    const { normalizedIds, normalizedCustoms } = normalizeSelectedCategories(
      requestedCategories,
      requestedCustomCategories
    );
    const defaultCategoryIds = getDefaultSensitiveCategories().map((cat) => cat.id);
    let effectiveCategoryIds: SensitiveCategoryId[] =
      normalizedIds.length > 0 ? normalizedIds : defaultCategoryIds;
    if (normalizedCustoms.length > 0 && !effectiveCategoryIds.includes('custom')) {
      effectiveCategoryIds = [...effectiveCategoryIds, 'custom'];
    }

    // 调试：记录用户选择的类别
    if (process.env.NODE_ENV !== 'production') {
      console.log('[api/analyze-image] Category selection:', {
        requestedCategories,
        normalizedIds,
        effectiveCategoryIds,
      });
    }

    const documentType = getDocumentTypeFromDataUrl(base64Image);
    if (!documentType) {
      await sendDiscordAlert({
        username: '/analyze-image',
        title: 'Invalid image URL',
        deviceInfo,
        variant: 'error',
      });
      logApiError({
        domain: DOMAIN,
        message: 'Invalid image URL',
        request,
      });
      return createApiResponse({
        code: '400-bad-request',
      });
    }

    const cleanedBase64 = base64Image.includes('data:')
      ? base64Image.replace(/^data:.*?;base64,/, '')
      : base64Image;
    let cachedFileBuffer: Buffer | null = null;
    const getUploadedFileBuffer = () => {
      if (!cachedFileBuffer) {
        cachedFileBuffer = Buffer.from(cleanedBase64, 'base64');
      }
      return cachedFileBuffer;
    };

    if (CONFIG.devLimits.enabled) {
      try {
        const fileSizeBytes = getUploadedFileBuffer().length;
        if (fileSizeBytes > CONFIG.devLimits.maxFileSizeBytes) {
          return createApiResponse({
            code: '400-bad-request',
            internalErrorCode: 'dev-max-file-size-reached',
            publicFacingMessage: `当前测试阶段限制文件大小不超过 ${Math.floor(
              CONFIG.devLimits.maxFileSizeBytes / 1024 ** 2
            )}MB。`,
          });
        }
      } catch (error) {
        logApiError({
        domain: DOMAIN,
          message: 'Failed to inspect upload size',
          error: error as Error,
        request,
      });
        return createApiResponse({
          code: '400-bad-request',
          publicFacingMessage: '文件内容无效，无法解析。',
        });
      }
    }

    // 如果是中国区，直接走阿里云 OCR，跳过 GCS
    if (process.env.DEPLOYMENT_REGION === 'china') {
      // 检查PDF页数（阿里云OCR只处理第一页）
      let pdfNumPages = 1;
      if (contentTypeIsPdf(documentType)) {
        try {
          const pdfDoc = await PDFDocument.load(new Uint8Array(getUploadedFileBuffer()));
          pdfNumPages = pdfDoc.getPageCount();

          if (pdfNumPages > 1) {
            console.warn(
              `[ALIYUN_OCR] PDF has ${pdfNumPages} pages, but only first page will be processed`
            );
          }
        } catch (error) {
          console.error('[ALIYUN_OCR] Failed to detect PDF page count:', error);
        }
      }

      const { errorResponse } = await validatePageQuota({
        requestedNumPages: pdfNumPages,
        deviceInfo,
        userId,
        ipAddress: deviceInfo.ipAddress,
        supabase: supabaseServiceRole,
        domain: DOMAIN,
        request,
      });
      if (!isNil(errorResponse)) {
        return errorResponse;
      }

      // 将 base64 上传到阿里云 OSS，拿签名 URL
      const buffer = getUploadedFileBuffer();
      const key = `uploads/${new Date().toISOString().slice(0, 10)}/${uuidv4()}.${documentType}`;
      const { signedUrl: ossSignedUrl, error: ossErr } = await uploadToAliyunOSS({
        buffer,
        key,
        contentType: documentType.includes('pdf') ? 'application/pdf' : `image/${documentType}`,
      });
      if (!ossSignedUrl) {
        const error = ossErr ?? new Error('Unknown OSS upload error');
        logApiError({ domain: DOMAIN, message: 'Aliyun OSS upload error', error, request });
        return createApiResponse({ code: '400-bad-request' });
      }

      // 处理多页PDF：将每页拆分并逐页识别
      let allOcrResults: any[] = [];

      if (contentTypeIsPdf(documentType) && pdfNumPages > 1) {
        // 多页PDF：需要拆分处理
        console.log(`[ALIYUN_OCR] Processing ${pdfNumPages} pages...`);

        try {
          const pdfDoc = await PDFDocument.load(new Uint8Array(getUploadedFileBuffer()));

          // 逐页处理
          for (let pageIndex = 0; pageIndex < pdfNumPages; pageIndex++) {
            console.log(`[ALIYUN_OCR] Processing page ${pageIndex + 1}/${pdfNumPages}`);

            // 创建只包含当前页的新PDF
            const singlePagePdf = await PDFDocument.create();
            const [copiedPage] = await singlePagePdf.copyPages(pdfDoc, [pageIndex]);
            singlePagePdf.addPage(copiedPage);
            const singlePageBuffer = Buffer.from(await singlePagePdf.save());

            // 上传单页PDF到OSS
            const pageKey = `uploads/${new Date().toISOString().slice(0, 10)}/${uuidv4()}_page${pageIndex + 1}.pdf`;
            const { signedUrl: pageOssUrl, error: pageOssErr } = await uploadToAliyunOSS({
              buffer: singlePageBuffer,
              key: pageKey,
              contentType: 'application/pdf',
            });

            if (!pageOssUrl) {
              console.error(`[ALIYUN_OCR] Failed to upload page ${pageIndex + 1}:`, pageOssErr);
              // 跳过当前页，继续处理下一页
              allOcrResults.push([]); // 添加空数组保持页码对应
            } else {
              // 识别当前页
              const { data: pageOcrResults, error: pageOcrError } = await aliyunOCRDetectText({
                gsImageUrl: pageOssUrl,
                isPdf: true,
              });

              if (pageOcrResults && pageOcrResults.length > 0) {
                allOcrResults.push(pageOcrResults[0]); // 每页返回一个数组
              } else {
                console.error(`[ALIYUN_OCR] Failed to process page ${pageIndex + 1}:`, pageOcrError);
                allOcrResults.push([]); // 添加空数组保持页码对应
              }
            }
          }
        } catch (error) {
          console.error('[ALIYUN_OCR] Error processing multi-page PDF:', error);
          logApiError({ domain: DOMAIN, message: 'Multi-page PDF processing error', error: error as Error, request });
          return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'Failed to process multi-page PDF.' });
        }
      } else {
        // 单页PDF或图片：直接识别
        const { data: ocrResults, error: ocrError } = await aliyunOCRDetectText({
          gsImageUrl: ossSignedUrl,
          isPdf: documentType === 'pdf' || contentTypeIsPdf(documentType),
        });

        if (!ocrResults) {
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          const error = ocrError || new Error('Unknown OCR error');
          logApiError({ domain: DOMAIN, message: 'Aliyun OCR error', error, request });
          return createApiResponse({ code: '400-bad-request' });
        }

        allOcrResults = ocrResults;
      }

      if (allOcrResults.length === 0) {
        return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'No text was detected.' });
      }

      const normalizedPages = normalizeOcrPages(allOcrResults);
      const detection = await runSensitiveDetection({
        pages: normalizedPages,
        categoryIds: effectiveCategoryIds,
        customCategories: normalizedCustoms,
      });

      const usage = detection.usage ?? {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      };
      const { rectangles } = detection;

      logDetectionSummary({
        stage: 'china',
        requestedCategories,
        effectiveCategoryIds,
        customCategories: normalizedCustoms,
        rectangles,
      });

      const tokenCost = estimatedTokenCost({
        inputTokens: usage.promptTokens,
        outputTokens: usage.completionTokens,
        model: AI_MODEL,
      });

      if (process.env.NODE_ENV !== 'production') {
        const inspectRectangles = rectangles.slice(0, 1).flat().slice(0, 5).map((rect) => ({
          labels: rect.labels,
          sensitive: rect.sensitive,
          text: rect.text.slice(0, 30),
        }));
        console.log('[api/analyze-image] returning rectangles sample (china)', inspectRectangles);
      }
      await insertDbRecord({
        supabase: supabaseServiceRole,
        request,
        deviceInfo,
        userId,
        document: {
          ip_address: deviceInfo.ipAddress,
          document_type: documentType,
          num_pages: pdfNumPages,
          ai_input_tokens: usage.promptTokens,
          ai_output_tokens: usage.completionTokens,
          ai_total_tokens: usage.totalTokens,
          ai_input_cost: tokenCost.inputTokenCost,
          ai_output_cost: tokenCost.outputTokenCost,
          ai_total_cost: tokenCost.totalTokenCost,
        },
      });

      return createApiResponse({ code: '200-success', data: { rectangles } });
    }

    const {
      gsUrl: gsImageUrl,
      publicUrl: publicImageUrl,
      fileUuid,
      numPages,
      outputFolderPath,
      error: gcsError,
    } = await uploadToGoogleCloudStorage({
      encodedFile: base64Image,
      fileType: documentType,
    });

    if (gcsError) {
      await sendDiscordAlert({
        username: '/analyze-image',
        title: 'Google Cloud Storage upload error',
        deviceInfo,
        variant: 'error',
      });
      logApiError({
        domain: DOMAIN,
        message: 'Google Cloud Storage upload error',
        error: gcsError,
        request,
      });
      return createApiResponse({ code: '400-bad-request' });
    }

    const { errorResponse } = await validatePageQuota({
      requestedNumPages: numPages,
      deviceInfo,
      userId,
      ipAddress: deviceInfo.ipAddress,
      supabase: supabaseServiceRole,
      domain: DOMAIN,
      request,
    });
    if (!isNil(errorResponse)) {
      return errorResponse;
    }

    // OCR
    const { data: ocrResults, error: ocrError } = await ocrDetectText({
      gsImageUrl,
      fileUuid,
    });
    if (!isNil(ocrError) || isNil(ocrResults)) {
      await sendDiscordAlert({
        username: '/analyze-image',
        title: 'Error detecting text with Google Vision',
        imageUrl: publicImageUrl,
        deviceInfo,
        variant: 'error',
        context: [
          {
            name: 'Error',
            value: ocrError?.message ?? 'Unknown error',
            inline: false,
          },
        ],
      });
      logApiError({
        domain: DOMAIN,
        message: 'Error detecting text with Google Vision',
        error: ocrError ?? new Error('Unknown error'),
        request,
      });
      await insertDbRecord({
        supabase: supabaseServiceRole,
        request,
        deviceInfo,
        userId,
        document: {
          ip_address: deviceInfo.ipAddress,
          document_type: documentType,
          ocr_error: ocrError?.message ?? 'Unknown error',
        },
      });
      return createApiResponse({ code: '400-bad-request' });
    }

    const { error: deleteError } = await deleteGoogleCloudStoragePath({
      folderPath: outputFolderPath,
    });
    if (deleteError) {
      await sendDiscordAlert({
        username: '/analyze-image',
        title: 'Error deleting Google Cloud Storage file',
        deviceInfo,
        variant: 'error',
      });
      logApiError({
        domain: DOMAIN,
        message: 'Error deleting Google Cloud Storage file',
        error: deleteError,
        request,
      });
    }

    if (ocrResults.length === 0) {
      await sendDiscordAlert({
        username: '/analyze-image',
        title: 'No text detected',
        imageUrl: publicImageUrl,
        deviceInfo,
        variant: 'error',
      });
      logApiError({
        domain: DOMAIN,
        message: 'No text detected',
        request,
      });
      await insertDbRecord({
        supabase: supabaseServiceRole,
        request,
        deviceInfo,
        userId,
        document: {
          ip_address: deviceInfo.ipAddress,
          document_type: documentType,
        },
      });
      return createApiResponse({
        code: '400-bad-request',
        publicFacingMessage: 'No text was detected.',
      });
    }

    const normalizedPages = normalizeOcrPages(ocrResults);
    const detection = await runSensitiveDetection({
      pages: normalizedPages,
      categoryIds: effectiveCategoryIds,
      customCategories: normalizedCustoms,
    });

    const usage = detection.usage ?? {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };
    const { rectangles } = detection;

    logDetectionSummary({
      stage: 'global',
      requestedCategories,
      effectiveCategoryIds,
      customCategories: normalizedCustoms,
      rectangles,
    });

    const tokenCost = estimatedTokenCost({
      inputTokens: usage.promptTokens,
      outputTokens: usage.completionTokens,
      model: AI_MODEL,
    });

    if (process.env.NODE_ENV !== 'production') {
      const inspectRectangles = rectangles.slice(0, 1).flat().slice(0, 5).map((rect) => ({
        labels: rect.labels,
        sensitive: rect.sensitive,
        text: rect.text.slice(0, 30),
      }));
      console.log('[api/analyze-image] returning rectangles sample (global)', inspectRectangles);
    }
    const tokenSummary =
      `Prompt: ${usage.promptTokens} = **${tokenCost.inputTokenCost}**,\n` +
      `Completion: ${usage.completionTokens} = **${tokenCost.outputTokenCost}**,\n` +
      `Total: ${usage.totalTokens} = **${tokenCost.totalTokenCost}**`;

    await insertDbRecord({
      supabase: supabaseServiceRole,
      request,
      deviceInfo,
      userId,
      document: {
        ip_address: deviceInfo.ipAddress,
        document_type: documentType,
        num_pages: numPages,
        ai_input_tokens: usage.promptTokens,
        ai_output_tokens: usage.completionTokens,
        ai_total_tokens: usage.totalTokens,
        ai_input_cost: tokenCost.inputTokenCost,
        ai_output_cost: tokenCost.outputTokenCost,
        ai_total_cost: tokenCost.totalTokenCost,
      },
    });

    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'Image successfully analyzed',
      imageUrl: publicImageUrl,
      deviceInfo,
      variant: 'success',
      context: [
        {
          name: 'Tokens',
          value: tokenSummary,
          inline: false,
        },
      ],
    });
    return createApiResponse({
      code: '200-success',
      data: { rectangles },
    });
  } catch (error) {
    if (error instanceof Error) {
      logApiError({
        domain: DOMAIN,
        message: 'Error analyzing image',
        error,
        request,
      });
    } else {
      logApiError({
        domain: DOMAIN,
        message: 'Unknown error analyzing image',
        request,
        context: { error },
      });
    }
    return createApiResponse({ code: '500-internal-server-error' });
  }
}
