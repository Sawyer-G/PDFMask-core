import { CONFIG } from '@/config';
import { generateAliyunSignedUrl, uploadToAliyunOSS, getClient as getAliyunClient } from '@/lib/google/aliyun-oss';
import { googleStorageClient } from '@/lib/google/google-storage-client';
import { FileStorageProvider } from '@pdfredact/shared-types/database';
import { format } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

type StoredArtifactReference = {
  storageProvider: FileStorageProvider;
  storageBucket: string;
  storagePath: string;
  fileSizeBytes: number;
};

const ARTIFACT_ALLOWED_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
};

const resolveExtension = ({
  providedExtension,
  contentType,
}: {
  providedExtension?: string;
  contentType?: string;
}) => {
  if (providedExtension) {
    return providedExtension.replace(/^\./, '').toLowerCase();
  }
  if (contentType && ARTIFACT_ALLOWED_EXTENSIONS[contentType]) {
    return ARTIFACT_ALLOWED_EXTENSIONS[contentType];
  }
  if (contentType?.includes('pdf')) {
    return 'pdf';
  }
  return 'pdf';
};

const normalizeBase64Input = ({
  data,
  fallbackContentType,
}: {
  data: string;
  fallbackContentType?: string;
}) => {
  let contentType = fallbackContentType ?? 'application/pdf';
  let base64Payload = data;
  if (data.startsWith('data:')) {
    const matches = data.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches || matches.length < 3) {
      throw new Error('Invalid data URL format');
    }
    [, contentType, base64Payload] = matches;
  }
  const buffer = Buffer.from(base64Payload, 'base64');
  if (Number.isNaN(buffer.length) || buffer.length === 0) {
    throw new Error('Invalid base64 payload');
  }
  return { contentType, buffer };
};

const shouldUseAliyun = () => {
  const envRegion = process.env.DEPLOYMENT_REGION;
  const region = typeof envRegion === 'string' ? envRegion.toLowerCase() : undefined;
  const result = region === 'china';
  if (process.env.NODE_ENV === 'development') {
    console.log('[shouldUseAliyun] DEPLOYMENT_REGION:', process.env.DEPLOYMENT_REGION, 'result:', result);
  }
  return result;
};

const buildArtifactPath = ({
  artifactType,
  extension,
  userId,
}: {
  artifactType: string;
  extension: string;
  userId: string;
}) => {
  const datePrefix = format(new Date(), 'yyyy/MM/dd');
  return `history/${userId}/${datePrefix}/${uuidv4()}-${artifactType}.${extension}`;
};

export const persistArtifactFromBase64 = async ({
  artifactType,
  base64Data,
  contentType,
  fileExtension,
  userId,
}: {
  artifactType: 'source' | 'redacted';
  base64Data: string;
  contentType?: string;
  fileExtension?: string;
  userId: string;
}): Promise<StoredArtifactReference> => {
  const { buffer, contentType: resolvedContentType } = normalizeBase64Input({
    data: base64Data,
    fallbackContentType: contentType,
  });
  const extension = resolveExtension({
    providedExtension: fileExtension,
    contentType: resolvedContentType,
  });
  const storagePath = buildArtifactPath({
    artifactType,
    extension,
    userId,
  });

  if (shouldUseAliyun()) {
    const bucket = process.env.ALIYUN_OSS_BUCKET_NAME;
    if (!bucket) {
      console.error('[persistArtifactFromBase64] ALIYUN_OSS_BUCKET_NAME is not configured');
      console.error('[persistArtifactFromBase64] DEPLOYMENT_REGION:', process.env.DEPLOYMENT_REGION);
      console.error('[persistArtifactFromBase64] shouldUseAliyun():', shouldUseAliyun());
      throw new Error('ALIYUN_OSS_BUCKET_NAME is not configured');
    }
    const uploadResult = await uploadToAliyunOSS({
      buffer,
      key: storagePath,
      contentType: resolvedContentType,
      urlExpiresSeconds: 60 * 5,
    });
    if (uploadResult.error) {
      console.error('[persistArtifactFromBase64] Aliyun OSS upload failed:', uploadResult.error);
      console.error('[persistArtifactFromBase64] Error details:', {
        message: uploadResult.error.message,
        stack: uploadResult.error.stack,
        name: uploadResult.error.name,
      });
      throw uploadResult.error;
    }
    return {
      storageProvider: 'aliyun',
      storageBucket: bucket,
      storagePath,
      fileSizeBytes: buffer.length,
    };
  }

  const bucket = CONFIG.google.storageBucketName;
  if (!bucket) {
    throw new Error('GOOGLE_STORAGE_BUCKET_NAME is not configured');
  }
  const file = googleStorageClient.bucket(bucket).file(storagePath);
  await file.save(buffer, {
    contentType: resolvedContentType,
    metadata: { cacheControl: 'private, max-age=0' },
  });

  return {
    storageProvider: 'gcs',
    storageBucket: bucket,
    storagePath,
    fileSizeBytes: buffer.length,
  };
};

export const getArtifactSignedUrl = async ({
  storageProvider,
  storageBucket,
  storagePath,
  expiresInSeconds = 60 * 10,
}: {
  storageProvider: FileStorageProvider;
  storageBucket: string;
  storagePath: string;
  expiresInSeconds?: number;
}) => {
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

  // 验证 storagePath 是否有效
  if (!storagePath || storagePath.trim() === '' || storagePath === 'temp') {
    console.error('[getArtifactSignedUrl] Invalid storagePath:', {
      storagePath,
      storageProvider,
      storageBucket,
    });
    throw new Error(`Invalid storage path: ${storagePath || 'empty'}`);
  }

  // 根据数据库记录的 storageProvider 来决定使用哪个存储
  // 不要强制转换，因为文件实际存储位置与数据库记录应该一致
  if (storageProvider === 'aliyun') {
    const url = generateAliyunSignedUrl({
      key: storagePath,
      expiresSeconds: expiresInSeconds,
    });
    return { url, expiresAt };
  }

  if (!storageBucket) {
    throw new Error('Missing storage bucket when generating signed URL');
  }

  const [url] = await googleStorageClient
    .bucket(storageBucket)
    .file(storagePath)
    .getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: expiresAt,
    });

  return { url, expiresAt };
};

/**
 * 直接从存储中获取文件内容（用于代理下载，避免 CORS 问题）
 */
export const getArtifactFileContent = async ({
  storageProvider,
  storageBucket,
  storagePath,
}: {
  storageProvider: FileStorageProvider;
  storageBucket: string;
  storagePath: string;
}): Promise<Buffer> => {
  // 验证 storagePath 是否有效
  if (!storagePath || storagePath.trim() === '' || storagePath === 'temp') {
    console.error('[getArtifactFileContent] Invalid storagePath:', {
      storagePath,
      storageProvider,
      storageBucket,
    });
    throw new Error(`Invalid storage path: ${storagePath || 'empty'}`);
  }

  if (storageProvider === 'aliyun') {
    // 从阿里云 OSS 获取文件
    const client = getAliyunClient();
    const result = await client.get(storagePath);
    if (result.content) {
      return Buffer.from(result.content);
    }
    throw new Error('Failed to get file content from Aliyun OSS');
  }

  // 从 Google Cloud Storage 获取文件
  if (!storageBucket) {
    throw new Error('Missing storage bucket when getting file content');
  }

  const file = googleStorageClient.bucket(storageBucket).file(storagePath);
  const [buffer] = await file.download();
  return buffer;
};

export type { StoredArtifactReference };
