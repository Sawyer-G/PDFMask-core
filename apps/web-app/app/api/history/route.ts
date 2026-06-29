import { persistArtifactFromBase64 } from '@/lib/history/storage';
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

const DOMAIN: LogDomain = 'api-history';
const STATUS_VALUES: FileProcessStatus[] = ['pending', 'processing', 'succeeded', 'failed'];
const STORAGE_PROVIDER_VALUES: FileStorageProvider[] = ['gcs', 'aliyun'];

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).catch(1),
  limit: z.coerce.number().int().min(1).max(50).default(20).catch(20),
  search: z.string().trim().min(1).max(255).optional().or(z.literal('').transform(() => undefined)),
  status: z.enum(STATUS_VALUES as [FileProcessStatus, ...FileProcessStatus[]]).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

const artifactInputSchema = z.discriminatedUnion('variant', [
  z.object({
    variant: z.literal('base64'),
    data: z.string().min(1, 'base64 data is required'),
    contentType: z.string().optional(),
    fileExtension: z.string().optional(),
  }),
  z.object({
    variant: z.literal('storage'),
    storageProvider: z.enum(STORAGE_PROVIDER_VALUES as [
      FileStorageProvider,
      ...FileStorageProvider[],
    ]),
    storageBucket: z.string().min(1),
    storagePath: z.string().min(1),
    fileSizeBytes: z.number().int().nonnegative().optional(),
  }),
]);

const createHistorySchema = z
  .object({
    fileName: z.string().min(1),
    fileSizeBytes: z.number().int().nonnegative().optional(),
    pageCount: z.number().int().positive().optional(),
    ruleName: z.string().optional(),
    status: z.enum(STATUS_VALUES as [FileProcessStatus, ...FileProcessStatus[]]).default('succeeded'),
    totalSensitiveCount: z.number().int().min(0).default(0),
    processedAt: z.string().datetime().optional(),
    metadata: z.record(z.unknown()).optional(),
    editorState: z.unknown().optional(),
    parentHistoryId: z.string().uuid().optional(),
    redactedFile: artifactInputSchema,
    sourceFile: artifactInputSchema.optional(),
  })
  .strict();

const toJson = (value: unknown): Json => {
  try {
    return JSON.parse(JSON.stringify(value ?? null)) as Json;
  } catch {
    throw new Error('Value is not JSON serializable');
  }
};

const mapHistoryRow = (row: any) => {
  const hasRedactedFile =
    row.artifacts?.some((artifact: any) => artifact.artifact_type === 'redacted') ?? false;
  return {
    id: row.id,
    file_name: row.file_name,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    num_pages: row.page_count,
    redacted_entity_count: row.total_sensitive_count,
    // 额外字段供详情页使用
    processed_at: row.processed_at,
    rule_name: row.rule_name,
    has_redacted_file: hasRedactedFile,
    can_resume_editing: Boolean(row.editor_state),
  };
};

export async function GET(request: NextRequest) {
  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  const user = userData.user ?? (DEV_BYPASS_AUTH ? devUser : null);

  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  const url = new URL(request.url);
  const queryParams = listQuerySchema.safeParse({
    page: url.searchParams.get('page') || undefined,
    limit: url.searchParams.get('limit') || undefined,
    search: url.searchParams.get('search') || undefined,
    status: url.searchParams.get('status') || undefined,
    dateFrom: url.searchParams.get('dateFrom') || undefined,
    dateTo: url.searchParams.get('dateTo') || undefined,
  });
  if (!queryParams.success) {
    console.error('[api-history] Query params validation error:', queryParams.error);
    return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'Invalid filters' });
  }
  const { page, limit, search, status, dateFrom, dateTo } = queryParams.data;

  let query = supabase
    .from('file_process_history')
    .select(
      `
        id,
        file_name,
        processed_at,
        created_at,
        updated_at,
        status,
        total_sensitive_count,
        rule_name,
        page_count,
        editor_state,
        artifacts:file_process_artifacts(artifact_type)
      `,
      { count: 'exact' }
    )
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('processed_at', { ascending: false })
    .order('id', { ascending: false });

  if (search) {
    query = query.ilike('file_name', `%${search}%`);
  }
  if (status) {
    query = query.eq('status', status);
  }
  if (dateFrom) {
    query = query.gte('processed_at', dateFrom);
  }
  if (dateTo) {
    query = query.lte('processed_at', dateTo);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await query.range(from, to);
  if (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to fetch history list', error, request });
    return createApiResponse({ code: '500-internal-server-error' });
  }

  return createApiResponse({
    code: '200-success',
    data: {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      items: (data ?? []).map(mapHistoryRow),
      pagination: {
        page,
        limit,
        total: count ?? 0,
        hasNextPage: typeof count === 'number' ? to + 1 < count : false,
      },
    },
  });
}

const normalizeArtifactInput = async ({
  input,
  artifactType,
  userId,
}: {
  input: z.infer<typeof artifactInputSchema>;
  artifactType: Extract<FileProcessArtifactType, 'redacted' | 'source'>;
  userId: string;
}) => {
  if (input.variant === 'base64') {
    return persistArtifactFromBase64({
      artifactType,
      base64Data: input.data,
      contentType: input.contentType,
      fileExtension: input.fileExtension,
      userId,
    });
  }

  return {
    storageProvider: input.storageProvider,
    storageBucket: input.storageBucket,
    storagePath: input.storagePath,
    fileSizeBytes: input.fileSizeBytes ?? null,
  };
};

export async function POST(request: NextRequest) {
  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  const user = userData.user ?? (DEV_BYPASS_AUTH ? devUser : null);

  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  // 使用 service role client 来绕过 RLS 策略（因为我们已经验证了用户身份）
  const supabaseServiceRole = supabaseServiceRoleClient();

  let parsedBody;
  try {
    parsedBody = createHistorySchema.parse(await request.json());
  } catch (error) {
    logApiError({ domain: DOMAIN, message: 'Invalid history payload', error, request });
    return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'Invalid payload' });
  }

  if (parsedBody.parentHistoryId) {
    const { data: parentRecord, error: parentError } = await supabaseServiceRole
      .from('file_process_history')
      .select('id')
      .eq('id', parsedBody.parentHistoryId)
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .maybeSingle();
    if (parentError) {
      logApiError({ domain: DOMAIN, message: 'Failed to validate parent history', error: parentError, request });
      return createApiResponse({ code: '500-internal-server-error' });
    }
    if (!parentRecord) {
      return createApiResponse({
        code: '400-bad-request',
        publicFacingMessage: 'Parent history record not found.',
      });
    }
  }

  let redactedArtifact;
  let sourceArtifact;

  try {
    redactedArtifact = await normalizeArtifactInput({
      input: parsedBody.redactedFile,
      artifactType: 'redacted',
      userId: user.id,
    });
    if (parsedBody.sourceFile) {
      sourceArtifact = await normalizeArtifactInput({
        input: parsedBody.sourceFile,
        artifactType: 'source',
        userId: user.id,
      });
    }
  } catch (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to persist artifact', error, request });
    return createApiResponse({
      code: '500-internal-server-error',
      publicFacingMessage: 'Failed to save files.',
    });
  }

  const insertPayload = {
    user_id: user.id,
    file_name: parsedBody.fileName,
    page_count: parsedBody.pageCount,
    rule_name: parsedBody.ruleName,
    status: parsedBody.status,
    total_sensitive_count: parsedBody.totalSensitiveCount,
    processed_at: parsedBody.processedAt ?? new Date().toISOString(),
    metadata: toJson(parsedBody.metadata ?? {}),
    editor_state: parsedBody.editorState ? toJson(parsedBody.editorState) : null,
    parent_history_id: parsedBody.parentHistoryId ?? null,
  };

  const { data, error } = await supabaseServiceRole
    .from('file_process_history')
    .insert(insertPayload)
    .select('id')
    .single();
  if (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to insert history record', error, request });
    return createApiResponse({ code: '500-internal-server-error' });
  }
  // TypeScript 推断 data 可能为 null，但 .single() 成功时保证有值
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!data) {
    logApiError({ domain: DOMAIN, message: 'Failed to insert history record: no data returned', error: null, request });
    return createApiResponse({ code: '500-internal-server-error' });
  }

  const artifactsToInsert: {
    history_id: string;
    artifact_type: FileProcessArtifactType;
    storage_provider: FileStorageProvider;
    storage_bucket: string;
    storage_path: string;
    file_size_bytes: number | null;
  }[] = [
    {
      history_id: data.id,
      artifact_type: 'redacted',
      storage_provider: redactedArtifact.storageProvider,
      storage_bucket: redactedArtifact.storageBucket,
      storage_path: redactedArtifact.storagePath,
      file_size_bytes: redactedArtifact.fileSizeBytes ?? null,
    },
  ];

  if (sourceArtifact) {
    artifactsToInsert.push({
      history_id: data.id,
      artifact_type: 'source',
      storage_provider: sourceArtifact.storageProvider,
      storage_bucket: sourceArtifact.storageBucket,
      storage_path: sourceArtifact.storagePath,
      file_size_bytes: sourceArtifact.fileSizeBytes ?? null,
    });
  }

  const { error: artifactError } = await supabaseServiceRole.from('file_process_artifacts').insert(artifactsToInsert);
  if (artifactError) {
    logApiError({ domain: DOMAIN, message: 'Failed to insert artifacts', error: artifactError, request });
    return createApiResponse({ code: '500-internal-server-error' });
  }

  return createApiResponse({
    code: '200-success',
    data: {
      historyId: data.id,
    },
  });
}
