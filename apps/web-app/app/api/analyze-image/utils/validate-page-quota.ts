import { CONFIG } from '@/config';
import { sendDiscordAlert } from '@/lib/discord/send-discord-notification';
import { getBillingService, getSubscriptionService } from '@/lib/commercial/container';
import { recentDocumentCountByIpAddress } from '@/lib/supabase/queries/recent-document-count-by-ip-address';
import { recentDocumentCountByUserId } from '@/lib/supabase/queries/recent-document-count-by-user-id';
import { Database } from '@pdfredact/shared-types/database';
import { DeviceInfo } from '@pdfredact/shared-types/device-info';
import { createApiResponse, type ApiInternalCode } from '@/utils/api-response';
import { logApiError, LogDomain } from '@/utils/logger';
import { SupabaseClient } from '@supabase/supabase-js';
import { isNil } from 'lodash';
import { NextResponse } from 'next/server';
import type { QuotaValidationResult } from '@/lib/commercial/interfaces';

type DetermineNumPagesRemainingResponse = {
  numPagesRemaining?: number;
  errorResponse?: NextResponse;
};

const DEV_LIMITS = CONFIG.devLimits;

const createDevLimitResponse = ({
  message,
  internalErrorCode,
}: {
  message: string;
  internalErrorCode: ApiInternalCode;
}) =>
  createApiResponse({
    code: '429-too-many-requests',
    internalErrorCode,
    publicFacingMessage: message,
  });

const enforceDevUploadLimits = async ({
  requestedNumPages,
  ipAddress,
  userId,
  supabase,
  deviceInfo,
  domain,
  request,
}: {
  requestedNumPages: number;
  ipAddress: string;
  userId?: string;
  supabase: SupabaseClient<Database>;
  deviceInfo: DeviceInfo;
  domain: LogDomain;
  request: Request;
}): Promise<DetermineNumPagesRemainingResponse | void> => {
  if (!DEV_LIMITS.enabled) {
    return undefined;
  }

  if (requestedNumPages > DEV_LIMITS.maxPages) {
    return {
      errorResponse: createDevLimitResponse({
        internalErrorCode: 'dev-max-page-limit-reached',
        message: `当前测试阶段限制 PDF 页数不超过 ${DEV_LIMITS.maxPages} 页。`,
      }),
    };
  }

  const maxDailyUploads = Math.max(DEV_LIMITS.maxDailyUploads, 0);
  if (maxDailyUploads === 0) {
    return undefined;
  }

  let countResult:
    | Awaited<ReturnType<typeof recentDocumentCountByUserId>>
    | Awaited<ReturnType<typeof recentDocumentCountByIpAddress>>;

  if (userId) {
    countResult = await recentDocumentCountByUserId({
      supabase,
      userId,
    });
  } else {
    countResult = await recentDocumentCountByIpAddress({
      supabase,
      ipAddress,
    });
  }

  if ('error' in countResult) {
    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'Error getting recent document count for dev limits',
      deviceInfo,
      variant: 'error',
    });
    logApiError({
      domain,
      message: 'Error getting recent document count for dev limits',
      error: countResult.error,
      request,
    });
    return {
      errorResponse: createApiResponse({ code: '400-bad-request' }),
    };
  }

  if (countResult.count >= maxDailyUploads) {
    return {
      errorResponse: createDevLimitResponse({
        internalErrorCode: 'dev-daily-upload-limit',
        message: `当前测试阶段每天仅支持上传 ${maxDailyUploads} 次，请明日再试。`,
      }),
    };
  }

  return undefined;
};

const evaluateFreeQuota = async ({
  requestedNumPages,
  ipAddress,
  deviceInfo,
  supabase,
  domain,
  request,
}: {
  requestedNumPages: number;
  ipAddress: string;
  deviceInfo: DeviceInfo;
  supabase: SupabaseClient<Database>;
  domain: LogDomain;
  request: Request;
}): Promise<DetermineNumPagesRemainingResponse> => {
  if (DEV_LIMITS.enabled) {
    return { numPagesRemaining: DEV_LIMITS.maxPages - requestedNumPages };
  }

  const { count: pagesRemainingToday, error } = await recentDocumentCountByIpAddress({
    supabase,
    ipAddress,
  });

  if (error) {
    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'Error getting recent document count by ip address',
      deviceInfo,
      variant: 'error',
    });
    logApiError({
      domain,
      message: 'Error getting recent document count by ip address',
      error,
      request,
    });
    return {
      errorResponse: createApiResponse({ code: '400-bad-request' }),
    };
  }

  if (requestedNumPages > 1) {
    return {
      errorResponse: createApiResponse({
        code: '429-too-many-requests',
        internalErrorCode: 'max-free-page-limit-reached',
      }),
    };
  }

  const numPagesRemaining = CONFIG.dailyRequestLimit - requestedNumPages - pagesRemainingToday;
  if (numPagesRemaining < 0) {
    return {
      errorResponse: createApiResponse({
        code: '429-too-many-requests',
        internalErrorCode: 'max-free-daily-limit-reached',
      }),
    };
  }

  return { numPagesRemaining };
};

export const validatePageQuota = async ({
  requestedNumPages,
  deviceInfo,
  ipAddress,
  supabase,
  domain,
  request,
  userId,
}: {
  requestedNumPages: number;
  ipAddress: string;
  deviceInfo: DeviceInfo;
  userId?: string;
  supabase: SupabaseClient<Database>;
  domain: LogDomain;
  request: Request;
}): Promise<DetermineNumPagesRemainingResponse> => {
  const devLimitResult = await enforceDevUploadLimits({
    requestedNumPages,
    ipAddress,
    userId,
    supabase,
    deviceInfo,
    domain,
    request,
  });
  if (devLimitResult?.errorResponse) {
    return devLimitResult;
  }
  if (DEV_LIMITS.enabled) {
    return { numPagesRemaining: DEV_LIMITS.maxPages - requestedNumPages };
  }

  if (isNil(userId)) {
    return evaluateFreeQuota({
      requestedNumPages,
      ipAddress,
      deviceInfo,
      supabase,
      domain,
      request,
    });
  }

  // 尝试使用商业功能验证配额
  const subscriptionService = getSubscriptionService();
  const billingService = getBillingService();

  if (subscriptionService && billingService) {
    try {
      const { subscription, subscriptionError } = await subscriptionService.getSubscription(userId, supabase);
      
  if (subscriptionError) {
    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'Error getting subscription, fallback to free quota',
      deviceInfo,
      variant: 'error',
    });
    logApiError({
      domain,
      message: 'Error getting subscription, fallback to free quota',
      error: subscriptionError,
      request,
    });
    return evaluateFreeQuota({
      requestedNumPages,
      ipAddress,
      deviceInfo,
      supabase,
      domain,
      request,
    });
  }

  if (isNil(subscription)) {
    console.warn('[validatePageQuota] Missing subscription, fallback to free quota');
    return evaluateFreeQuota({
      requestedNumPages,
      ipAddress,
      deviceInfo,
      supabase,
      domain,
      request,
    });
  }

  if (subscription.cancel_at_period_end) {
    return {
      errorResponse: createApiResponse({
        code: '429-too-many-requests',
        publicFacingMessage: 'Subscription has expired. Please renew your subscription.',
      }),
    };
  }

      const validationResult = await billingService.validatePageQuota(
        requestedNumPages,
    userId,
        ipAddress,
        supabase
      );

      if (!validationResult.allowed) {
        if (validationResult.errorResponse) {
          return { errorResponse: validationResult.errorResponse };
        }
    await sendDiscordAlert({
      username: '/analyze-image',
      title: 'Customer subscription limit reached',
      deviceInfo,
      variant: 'error',
      context: [
        {
          name: 'User Id',
          value: userId,
          inline: true,
        },
      ],
    });
    return {
      errorResponse: createApiResponse({
        code: '429-too-many-requests',
        internalErrorCode: 'max-subscription-plan-limit-reached',
      }),
    };
  }

      return { numPagesRemaining: validationResult.numPagesRemaining };
    } catch (error) {
      // 商业功能出错，回退到免费配额
      logApiError({
        domain,
        message: 'Error in commercial subscription validation, fallback to free quota',
        error: error as Error,
        request,
      });
      return evaluateFreeQuota({
        requestedNumPages,
        ipAddress,
        deviceInfo,
        supabase,
        domain,
        request,
      });
    }
  }

  // 商业功能未启用，使用免费配额
  return evaluateFreeQuota({
    requestedNumPages,
    ipAddress,
    deviceInfo,
    supabase,
    domain,
    request,
  });
};
