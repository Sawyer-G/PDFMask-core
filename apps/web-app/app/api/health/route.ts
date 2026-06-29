import { envConfig } from '@/lib/config/region';
import { createApiResponse } from '@/utils/api-response';

// 在模块加载时执行配置检查
import '@/lib/config/startup-check';

export async function GET() {
  try {
    const serviceInfo = envConfig.getServiceInfo();
    const isValid = envConfig.validateEnvironment();

    return createApiResponse({
      code: '200-success',
      data: {
        ...serviceInfo,
        isValid,
        status: isValid ? 'healthy' : 'configuration_error',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    return createApiResponse({
      code: '500-internal-server-error',
      publicFacingMessage: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
