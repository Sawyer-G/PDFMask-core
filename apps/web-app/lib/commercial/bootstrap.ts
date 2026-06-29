import { isCommercialEnabled } from './container';
import { loadCommercialContainerModule, isCommercialModuleConfigured } from './loader';

let bootstrapPromise: Promise<boolean> | null = null;

/**
 * 尝试加载并初始化 web-app-commercial。
 * 幂等：多次调用共享同一次 bootstrap 结果。
 */
export async function bootstrapCommercialModule(): Promise<boolean> {
  if (!isCommercialModuleConfigured()) {
    console.log('[Commercial] Disabled via COMMERCIAL_MODULE_ENABLED=false');
    return false;
  }

  if (isCommercialEnabled()) {
    return true;
  }

  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const commercialModule = await loadCommercialContainerModule();
      if (!commercialModule) {
        console.log('[Commercial] web-app-commercial not found; running in open-source mode');
        return false;
      }

      await commercialModule.initializeCommercial();
      console.log('[Commercial] web-app-commercial initialized');
      return true;
    })().catch((error) => {
      bootstrapPromise = null;
      console.error('[Commercial] Failed to initialize web-app-commercial:', error);
      return false;
    });
  }

  return bootstrapPromise;
}

/**
 * 服务端同步入口：触发 bootstrap，不阻塞当前请求。
 */
export function ensureCommercialModuleBootstrapped(): void {
  if (typeof window !== 'undefined') {
    return;
  }

  void bootstrapCommercialModule();
}
