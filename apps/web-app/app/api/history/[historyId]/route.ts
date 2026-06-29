import { supabaseServerClient } from '@/lib/supabase/server';
import { supabaseServiceRoleClient } from '@/lib/supabase/service-role';
import {
  FileProcessArtifactType,
  FileProcessStatus,
  FileStorageProvider,
  Json,
} from '@pdfredact/shared-types/database';
import { createApiResponse } from '@/utils/api-response';
import { LogDomain, logApiError } from '@/utils/logger';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { DEV_BYPASS_AUTH, getDevUser } from '@/lib/history/dev-auth';
import { persistArtifactFromBase64 } from '@/lib/history/storage';

const DOMAIN: LogDomain = 'api-history-detail';
const STATUS_VALUES: FileProcessStatus[] = ['pending', 'processing', 'succeeded', 'failed'];

const paramsSchema = z.object({
  historyId: z.string().uuid(),
});

const patchSchema = z
  .object({
    status: z.enum(STATUS_VALUES as [FileProcessStatus, ...FileProcessStatus[]]).optional(),
    totalSensitiveCount: z.number().int().min(0).optional(),
    ruleName: z.string().nullable().optional(),
    processedAt: z.string().datetime().optional(),
    pageCount: z.number().int().positive().nullable().optional(),
    metadata: z.record(z.unknown()).optional(),
    editorState: z.unknown().nullable().optional(),
    redactedFile: z
      .object({
        variant: z.literal('base64'),
        data: z.string().min(1),
        contentType: z.string().optional(),
        fileExtension: z.string().optional(),
      })
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

const toJson = (value: unknown): Json => {
  try {
    return JSON.parse(JSON.stringify(value ?? null)) as Json;
  } catch {
    throw new Error('Value is not JSON serializable');
  }
};

const mapArtifact = (artifact: {
  id: string;
  artifact_type: FileProcessArtifactType;
  storage_provider: FileStorageProvider;
  storage_bucket: string;
  storage_path: string;
  file_size_bytes: number | null;
  created_at: string;
}) => ({
  id: artifact.id,
  type: artifact.artifact_type,
  storageProvider: artifact.storage_provider,
  storageBucket: artifact.storage_bucket,
  storagePath: artifact.storage_path,
  fileSizeBytes: artifact.file_size_bytes,
  createdAt: artifact.created_at,
});

const mapHistoryDetail = (
  row: {
    id: string;
    file_name: string;
    processed_at: string | null;
    status: FileProcessStatus;
    total_sensitive_count: number;
    rule_name: string | null;
    page_count: number | null;
    file_size_bytes: number | null;
    metadata: Json | null;
    editor_state: Json | null;
    parent_history_id: string | null;
    created_at: string;
    updated_at: string;
    artifacts?: {
      id: string;
      artifact_type: FileProcessArtifactType;
      storage_provider: FileStorageProvider;
      storage_bucket: string;
      storage_path: string;
      file_size_bytes: number | null;
      created_at: string;
    }[];
  }
) => ({
  id: row.id,
  fileName: row.file_name,
  processedAt: row.processed_at,
  status: row.status,
  totalSensitiveCount: row.total_sensitive_count,
  ruleName: row.rule_name,
  pageCount: row.page_count,
  fileSizeBytes: row.file_size_bytes,
  metadata: row.metadata,
  editorState: row.editor_state,
  parentHistoryId: row.parent_history_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  artifacts: row.artifacts?.map(mapArtifact) ?? [],
});

const getHistoryRecord = async (historyId: string, request: NextRequest) => {
  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  // 优先使用真实用户，只有在没有真实用户且启用 BYPASS 时才使用 dev user
  const user = userData.user || (DEV_BYPASS_AUTH ? devUser : null);

  if (!user) {
    return { response: createApiResponse({ code: '401-unauthorized' }) };
  }

  const { data, error } = await supabase
    .from('file_process_history')
    .select(
      `
        id,
        file_name,
        processed_at,
        status,
        total_sensitive_count,
        rule_name,
        page_count,
        file_size_bytes,
        metadata,
        editor_state,
        parent_history_id,
        created_at,
        updated_at,
        artifacts:file_process_artifacts(
          id,
          artifact_type,
          storage_provider,
          storage_bucket,
          storage_path,
          file_size_bytes,
          created_at
        )
      `
    )
    .eq('id', historyId)
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return {
        response: createApiResponse({
          code: '400-bad-request',
          publicFacingMessage: 'History not found.',
        }),
      };
    }
    logApiError({ domain: DOMAIN, message: 'Failed to fetch history detail', error, request });
    return { response: createApiResponse({ code: '500-internal-server-error' }) };
  }

  return { record: data };
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ historyId: string }> },
) {
  const params = await context.params;
  const parsedParams = paramsSchema.safeParse(params);
  if (!parsedParams.success) {
    return createApiResponse({ code: '400-bad-request' });
  }

  const { record, response } = await getHistoryRecord(parsedParams.data.historyId, _request);
  if (response) {
    return response;
  }
  // TypeScript 推断 record 可能为 undefined，但实际不会发生（getHistoryRecord 保证返回 record 或 response）
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!record) {
    return createApiResponse({
      code: '500-internal-server-error',
      publicFacingMessage: 'Unexpected missing record.',
    });
  }

  return createApiResponse({
    code: '200-success',
    data: mapHistoryDetail(record),
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ historyId: string }> },
) {
  const params = await context.params;
  const parsedParams = paramsSchema.safeParse(params);
  if (!parsedParams.success) {
    return createApiResponse({ code: '400-bad-request' });
  }

  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  // 优先使用真实用户，只有在没有真实用户且启用 BYPASS 时才使用 dev user
  const user = userData.user || (DEV_BYPASS_AUTH ? devUser : null);
  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  let body;
  try {
    body = patchSchema.parse(await request.json());
  } catch (error) {
    return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'Invalid payload' });
  }

  const updatePayload: Record<string, unknown> = {};
  if (body.status) updatePayload.status = body.status;
  if (typeof body.totalSensitiveCount === 'number') {
    updatePayload.total_sensitive_count = body.totalSensitiveCount;
  }
  if ('ruleName' in body) {
    updatePayload.rule_name = body.ruleName ?? null;
  }
  if (body.processedAt) updatePayload.processed_at = body.processedAt;
  if ('pageCount' in body) {
    updatePayload.page_count = body.pageCount ?? null;
  }
  if (body.metadata) {
    try {
      updatePayload.metadata = toJson(body.metadata);
    } catch (error) {
      return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'Metadata must be JSON' });
    }
  }
  if ('editorState' in body) {
    updatePayload.editor_state = body.editorState ? toJson(body.editorState) : null;
  }

  const supabaseServiceRole = supabaseServiceRoleClient();
  const { error } = await supabaseServiceRole
    .from('file_process_history')
    .update(updatePayload)
    .eq('id', parsedParams.data.historyId)
    .eq('user_id', user.id);
  if (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to update history', error, request });
    return createApiResponse({ code: '500-internal-server-error' });
  }

  // 如果提供了 redactedFile，更新 artifact 的存储路径
  if (body.redactedFile) {
    try {
      const artifactRef = await persistArtifactFromBase64({
        artifactType: 'redacted',
        base64Data: body.redactedFile.data,
        contentType: body.redactedFile.contentType,
        fileExtension: body.redactedFile.fileExtension,
        userId: user.id,
      });

      // 更新 artifact 记录
      const { error: artifactError } = await supabaseServiceRole
        .from('file_process_artifacts')
        .update({
          storage_provider: artifactRef.storageProvider,
          storage_bucket: artifactRef.storageBucket,
          storage_path: artifactRef.storagePath,
          file_size_bytes: artifactRef.fileSizeBytes,
        })
        .eq('history_id', parsedParams.data.historyId)
        .eq('artifact_type', 'redacted');

      if (artifactError) {
        logApiError({
          domain: DOMAIN,
          message: 'Failed to update artifact storage path',
          error: artifactError,
          request,
        });
        // 不返回错误，因为历史记录已经更新成功
      }
    } catch (persistError) {
      logApiError({
        domain: DOMAIN,
        message: 'Failed to persist artifact file',
        error: persistError,
        request,
      });
      // 不返回错误，因为历史记录已经更新成功
    }
  }

  return createApiResponse({ code: '200-success', data: { historyId: parsedParams.data.historyId } });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ historyId: string }> },
) {
  const params = await context.params;
  const parsedParams = paramsSchema.safeParse(params);
  if (!parsedParams.success) {
    return createApiResponse({ code: '400-bad-request' });
  }

  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  // 优先使用真实用户，只有在没有真实用户且启用 BYPASS 时才使用 dev user
  const user = userData.user || (DEV_BYPASS_AUTH ? devUser : null);
  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  const { error } = await supabase
    .from('file_process_history')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', parsedParams.data.historyId)
    .eq('user_id', user.id);
  if (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to delete history', error, request: _request });
    return createApiResponse({ code: '500-internal-server-error' });
  }

  return createApiResponse({ code: '200-success', data: { historyId: parsedParams.data.historyId } });
}
