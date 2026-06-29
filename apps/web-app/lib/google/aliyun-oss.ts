import OSS from 'ali-oss';

type UploadResult =
  | { signedUrl: string; key: string; error: null }
  | { signedUrl: null; key: null; error: Error };

const getClient = () => {
  const rawRegion = process.env.ALIYUN_OSS_REGION;
  const accessKeyId = process.env.ALIYUN_OSS_ACCESS_KEY_ID;
  const accessKeySecret = process.env.ALIYUN_OSS_ACCESS_KEY_SECRET;
  const bucket = process.env.ALIYUN_OSS_BUCKET_NAME;

  if (!rawRegion) {
    throw new Error('ALIYUN_OSS_REGION is not configured');
  }
  if (!accessKeyId) {
    throw new Error('ALIYUN_OSS_ACCESS_KEY_ID is not configured');
  }
  if (!accessKeySecret) {
    throw new Error('ALIYUN_OSS_ACCESS_KEY_SECRET is not configured');
  }
  if (!bucket) {
    throw new Error('ALIYUN_OSS_BUCKET_NAME is not configured');
  }

  // 兼容传入 "cn-hangzhou" 的场景，按 SDK 要求补全为 "oss-cn-hangzhou"
  const region = rawRegion.startsWith('oss-') ? rawRegion : `oss-${rawRegion}`;
  return new OSS({
    region,
    accessKeyId,
    accessKeySecret,
    bucket,
    secure: true, // 使用 HTTPS，避免某些环境的明文 http/DNS 问题
  });
};

export const uploadToAliyunOSS = async ({
  buffer,
  key,
  contentType,
  urlExpiresSeconds = 60 * 60, // 1 hour - 阿里云OCR处理可能耗时较长
}: {
  buffer: Buffer;
  key: string;
  contentType: string;
  urlExpiresSeconds?: number;
}): Promise<UploadResult> => {
  try {
    const client = getClient();
    await client.put(key, buffer, {
      headers: { 'Content-Type': contentType },
    });

    const signedUrl = client.signatureUrl(key, { expires: urlExpiresSeconds });
    return { signedUrl, key, error: null };
  } catch (e) {
    return {
      signedUrl: null,
      key: null,
      error: e instanceof Error ? e : new Error('OSS upload error'),
    };
  }
};

export const generateAliyunSignedUrl = ({
  key,
  expiresSeconds = 60 * 10,
}: {
  key: string;
  expiresSeconds?: number;
}) => {
  const client = getClient();
  return client.signatureUrl(key, { expires: expiresSeconds });
};

// 导出 getClient 供其他模块使用
export { getClient };
