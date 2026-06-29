import { CONFIG } from '@/config';
import { getRouteUrl } from '@/routing/get-route-url';
import { RECTANGLE_SCHEMA } from '@pdfredact/shared-types/rectangle';
import { API_DATA_SCHEMA } from '@/utils/api-response';
import { LogDomain, logError } from '@/utils/logger';
import { Text } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import { useMutation, UseMutationOptions } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { BoundingBoxWithMetadata } from './use-pdf';

const DOMAIN: LogDomain = 'use-analyze-image';

type Variables = {
  imageUrl: string;
  selectedCategories?: string[];
  customCategories?: string[];
};

const ANALYZE_SUCCESS_SCHEMA = z.object({
  rectangles: z.array(z.array(RECTANGLE_SCHEMA)),
});

const generateClientUuid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID();
    } catch {
      // fall through to fallback
    }
  }
  return `rect_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const useAnalyzeImage = (
  options: UseMutationOptions<BoundingBoxWithMetadata[][] | undefined, Error, Variables> & {
    selectedCategories?: string[];
    customCategories?: string[];
  }
) => {
  const router = useRouter();
  const { selectedCategories, customCategories, ...mutationOptions } = options;

  return useMutation<BoundingBoxWithMetadata[][] | undefined, Error, Variables>({
    mutationFn: async (args) => {
      try {
        const requestBody: {
          imageUrl: string;
          selectedCategories?: string[];
          customCategories?: string[];
        } = {
          imageUrl: args.imageUrl,
        };

        // 优先使用调用时传递的参数，如果没有则使用 hook 初始化时的参数
        // 注意：空数组 [] 也是有效的选择（表示不选择任何类别）
        if (args.selectedCategories !== undefined) {
          requestBody.selectedCategories = args.selectedCategories;
        } else if (selectedCategories !== undefined) {
          requestBody.selectedCategories = selectedCategories;
        }
        if (args.customCategories !== undefined) {
          requestBody.customCategories = args.customCategories;
        } else if (customCategories !== undefined) {
          requestBody.customCategories = customCategories;
        }

        const response = await fetch('/api/analyze-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });
        if (process.env.NEXT_PUBLIC_DEBUG_REDACTION === '1') {
          const rawText = await response.clone().text();
          console.log('[debug] raw response', rawText);
        }

        const data = await response.json();

        const parsedResult = API_DATA_SCHEMA(ANALYZE_SUCCESS_SCHEMA).safeParse(data);
        if (!parsedResult.success) {
          console.error('[useAnalyzeImage] parse error', parsedResult.error, data);
          throw parsedResult.error;
        }
        const parsed = parsedResult.data;
        if (parsed.success) {
          if (process.env.NEXT_PUBLIC_DEBUG_REDACTION === '1') {
            const inspectRaw = parsed.data.rectangles.map((page, pageIndex) =>
              page.slice(0, 5).map((rect) => ({
                page: pageIndex,
                labels: Array.isArray((rect as { labels?: string[] }).labels)
                  ? [...((rect as { labels?: string[] }).labels ?? [])]
                  : (rect as { labels?: string[] }).labels,
                labelCount: Array.isArray((rect as { labels?: string[] }).labels)
                  ? ((rect as { labels?: string[] }).labels ?? []).length
                  : 0,
                sensitive: rect.sensitive,
                textSample: rect.text?.slice(0, 30),
              }))
            );
            console.log('[useAnalyzeImage] raw rectangles', inspectRaw);
            try {
              console.log('[useAnalyzeImage] raw rectangles raw', JSON.stringify(inspectRaw, null, 2));
            } catch {
              // ignore stringify error
            }
          }
          // 阿里云OCR现在直接返回归一化坐标[0,1]，与Google Vision API保持一致
          // 不需要额外的归一化处理
          const rectangles: BoundingBoxWithMetadata[][] = parsed.data.rectangles.map((page) =>
            page.map((rect) => {
              const labels = Array.isArray((rect as { labels?: string[] }).labels)
                ? (rect as { labels?: string[] }).labels
                : undefined;
              return {
                ...rect,
                id: generateClientUuid(),
                source: 'server' as const,
                text: rect.text,
                labels,
              } satisfies BoundingBoxWithMetadata;
            })
          );
          if (process.env.NEXT_PUBLIC_DEBUG_REDACTION === '1') {
            const inspectNormalized = rectangles.map((page, pageIndex) =>
              page.slice(0, 5).map((rect) => ({
                page: pageIndex,
                labels: Array.isArray(rect.labels) ? [...rect.labels] : rect.labels,
                labelCount: Array.isArray(rect.labels) ? rect.labels.length : 0,
                sensitive: rect.sensitive,
                source: rect.source,
                textSample: rect.text?.slice(0, 30),
              }))
            );
            console.log('[useAnalyzeImage] normalized rectangles', inspectNormalized);
            try {
              console.log('[useAnalyzeImage] normalized rectangles raw', JSON.stringify(inspectNormalized, null, 2));
            } catch {
              // ignore stringify error
            }
          }
          return rectangles;
        }

        switch (parsed.internalErrorCode) {
          case 'max-free-daily-limit-reached':
          modals.openConfirmModal({
            title: 'Daily limit reached',
            children: (
              <Text size="sm">
                You have reached the daily limit. If you'd like to automatically redact more
                documents please check out our subscription plans.
              </Text>
            ),
            labels: { confirm: 'See Plans', cancel: 'Cancel' },
            onConfirm: () => router.push(getRouteUrl({ to: '/plans' })),
          });
          return undefined;
          case 'max-free-page-limit-reached':
          modals.openConfirmModal({
            title: 'Subscription plan required',
            children: (
              <Text size="sm">
                Only subscription plans can analyze documents with more than 1 page. If you'd like
                to analyze more pages please check out our subscription plans.
              </Text>
            ),
            labels: { confirm: 'See Plans', cancel: 'Cancel' },
            onConfirm: () => router.push(getRouteUrl({ to: '/plans' })),
          });
          return undefined;
          case 'max-subscription-plan-limit-reached':
          modals.openConfirmModal({
            title: 'Subscription limit reached',
            children: (
              <>
                <Text size="sm">
                  You have reached the subscription limit. You must wait until the next billing
                  period to continue.
                </Text>
                <Text mt="xs" size="sm">
                  If you'd like to upgrade please reach out to me at{' '}
                  <a href={`mailto:${CONFIG.support.email}`}>{CONFIG.support.email}</a>.
                </Text>
              </>
            ),
            labels: { confirm: 'Send email', cancel: 'Got it' },
            onConfirm: () => {
              window.open(`mailto:${CONFIG.support.email}`, '_blank');
            },
          });
          return undefined;
          case 'dev-max-page-limit-reached':
            notifications.show({
              title: '页数超出测试限制',
              message: '当前测试阶段仅支持 10 页以内的文档，请裁剪后重试。',
              color: 'yellow',
            });
            return undefined;
          case 'dev-max-file-size-reached':
            notifications.show({
              title: '文件过大',
              message: '当前测试阶段仅支持 10MB 以下的文件，请压缩后重试。',
              color: 'yellow',
            });
            return undefined;
          case 'dev-daily-upload-limit':
            notifications.show({
              title: '已达每日测试次数',
              message: '当前测试阶段每天最多上传 10 次，请明日再试。',
              color: 'yellow',
            });
            return undefined;
        }

        throw new Error('An unknown error has occurred.');
      } catch (err) {
        logError({
          domain: DOMAIN,
          message: 'Error in useAnalyzeImage',
          error: err,
          context: {
            debug:
              err instanceof Error
                ? {
                    name: err.name,
                    message: err.message,
                    stack: err.stack,
                  }
                : err,
          },
        });
        console.error('[useAnalyzeImage] mutation failed', err);
        throw err;
      }
    },
    onError: (error, variables, context) => {
      logError({ domain: DOMAIN, message: 'Error in useAnalyzeImage', error });
      notifications.show({
        title: 'Error',
        message: 'Failed to analyze image. Please try again.',
        color: 'red',
      });
      mutationOptions.onError?.(error, variables, context);
    },
    ...mutationOptions,
  });
};
