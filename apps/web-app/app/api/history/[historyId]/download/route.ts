import { getArtifactSignedUrl, getArtifactFileContent } from '@/lib/history/storage';
import { supabaseServerClient } from '@/lib/supabase/server';
import { createApiResponse } from '@/utils/api-response';
import { LogDomain, logApiError } from '@/utils/logger';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { DEV_BYPASS_AUTH, getDevUser } from '@/lib/history/dev-auth';

const DOMAIN: LogDomain = 'api-history-download';

const paramsSchema = z.object({
  historyId: z.string().uuid(),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ historyId: string }> },
) {
  const params = await context.params;
  const parsedParams = paramsSchema.safeParse(params);
  if (!parsedParams.success) {
    return createApiResponse({ code: '400-bad-request' });
  }

  // 检查是否需要代理下载（直接返回文件内容）
  const { searchParams } = request.nextUrl;
  const proxy = searchParams.get('proxy') === 'true';
  // 支持选择 artifact 类型：'source'（原始文件）或 'redacted'（脱敏后的文件）
  // 默认是 'redacted'（用于下载），继续编辑时使用 'source'
  const typeParam = searchParams.get('type');
  const artifactType = (typeParam === 'source' || typeParam === 'redacted') ? typeParam : 'redacted';

  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  // 优先使用真实用户，只有在没有真实用户且启用 BYPASS 时才使用 dev user
  const user = userData.user || (DEV_BYPASS_AUTH ? devUser : null);
  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  const { data: historyRecord, error: historyError } = await supabase
    .from('file_process_history')
    .select('id')
    .eq('id', parsedParams.data.historyId)
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .maybeSingle();
  if (historyError) {
    logApiError({ domain: DOMAIN, message: 'Failed to verify history ownership', error: historyError, request });
    return createApiResponse({ code: '500-internal-server-error' });
  }
  if (!historyRecord) {
    return createApiResponse({
      code: '400-bad-request',
      publicFacingMessage: 'History record not found.',
    });
  }

  // 先尝试获取指定类型的 artifact
  let { data: artifact, error: artifactError } = await supabase
    .from('file_process_artifacts')
    .select('storage_provider, storage_bucket, storage_path')
    .eq('history_id', parsedParams.data.historyId)
    .eq('artifact_type', artifactType)
    .maybeSingle();

  // 如果请求的是 source 但没有找到，尝试 fallback 到 redacted
  let usedFallback = false;
  if (artifactError || !artifact) {
    if (artifactType === 'source') {
      // 尝试使用 redacted artifact 作为 fallback
      const { data: fallbackArtifact, error: fallbackError } = await supabase
    .from('file_process_artifacts')
    .select('storage_provider, storage_bucket, storage_path')
    .eq('history_id', parsedParams.data.historyId)
    .eq('artifact_type', 'redacted')
        .maybeSingle();

      if (!fallbackError && fallbackArtifact) {
        // 使用 redacted artifact 作为 fallback
        artifact = fallbackArtifact;
        artifactError = null;
        usedFallback = true;
      } else {
        // 如果连 redacted 也没有，返回错误
        if (artifactError?.code === 'PGRST116' || fallbackError?.code === 'PGRST116') {
          return createApiResponse({
            code: '400-bad-request',
            publicFacingMessage: '原始文件不可用，且脱敏后的文件也不可用。',
          });
        }
        logApiError({ domain: DOMAIN, message: `Failed to fetch ${artifactType} artifact and fallback failed`, error: artifactError || fallbackError, request });
        return createApiResponse({ code: '500-internal-server-error' });
      }
    } else {
      // 请求的是 redacted，直接返回错误
      if (artifactError?.code === 'PGRST116') {
      return createApiResponse({
        code: '400-bad-request',
          publicFacingMessage: '脱敏后的文件不可用。',
      });
    }
      logApiError({ domain: DOMAIN, message: `Failed to fetch ${artifactType} artifact`, error: artifactError, request });
    return createApiResponse({ code: '500-internal-server-error' });
    }
  }
  // TypeScript 推断 artifact 可能为 null，但 .single() 成功时保证有值
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!artifact) {
    return createApiResponse({
      code: '500-internal-server-error',
      publicFacingMessage: 'Artifact not found.',
    });
  }

  // 验证 artifact 数据
  if (!artifact.storage_path || artifact.storage_path.trim() === '' || artifact.storage_path === 'temp') {
    // 检查历史记录状态，如果是 processing，说明文件还在处理中
    let historyStatus: { status: string } | null = null;
    try {
      const { data, error: statusError } = await supabase
        .from('file_process_history')
        .select('status')
        .eq('id', parsedParams.data.historyId)
        .maybeSingle();

      if (statusError) {
        logApiError({
          domain: DOMAIN,
          message: 'Failed to fetch history status',
          error: statusError,
          request,
        });
      } else {
        historyStatus = data;
      }
    } catch (err) {
      logApiError({
        domain: DOMAIN,
        message: 'Exception while fetching history status',
        error: err,
        request,
      });
    }

    logApiError({
      domain: DOMAIN,
      message: 'Invalid storage_path in artifact',
      error: new Error(`Invalid storage_path: ${artifact.storage_path}, status: ${historyStatus?.status || 'unknown'}`),
      request,
    });

    if (historyStatus?.status === 'processing') {
      return createApiResponse({
        code: '400-bad-request',
        publicFacingMessage: '文件正在处理中，请稍后再试。',
      });
    }

    return createApiResponse({
      code: '400-bad-request',
      publicFacingMessage: '文件存储路径无效。此记录可能已损坏或文件尚未上传完成。',
    });
  }

  try {
    // 如果需要代理下载，直接返回文件内容
    if (proxy) {
      const fileBuffer = await getArtifactFileContent({
        storageProvider: artifact.storage_provider,
        storageBucket: artifact.storage_bucket,
        storagePath: artifact.storage_path,
      });

      const filename = usedFallback ? 'redacted.pdf' : (artifactType === 'source' ? 'source.pdf' : 'redacted.pdf');
      return new Response(fileBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'private, max-age=0',
          // 如果使用了 fallback，添加一个 header 提示前端
          ...(usedFallback ? { 'X-Used-Fallback': 'true' } : {}),
        },
      });
    }

    // 否则返回签名 URL
    const { url, expiresAt } = await getArtifactSignedUrl({
      storageProvider: artifact.storage_provider,
      storageBucket: artifact.storage_bucket,
      storagePath: artifact.storage_path,
    });

    return createApiResponse({
      code: '200-success',
      data: {
        downloadUrl: url,
        expiresAt: expiresAt.toISOString(),
      },
    });
  } catch (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to generate download URL', error, request });
    return createApiResponse({
      code: '500-internal-server-error',
      publicFacingMessage: 'Unable to generate download link.',
    });
  }
}
