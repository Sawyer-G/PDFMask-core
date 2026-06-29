/**
 * 商业模块动态加载器（开源部分）
 *
 * 通过动态 import 加载 web-app-commercial，避免开源仓库强依赖专有模块。
 * 模块不存在时返回 null，应用以纯开源模式运行。
 */

const isCommercialModuleEnabled = (): boolean =>
  process.env.COMMERCIAL_MODULE_ENABLED !== 'false';

async function importOptionalCommercialModule<T>(modulePath: string): Promise<T | null> {
  try {
    const loaded = await import(/* webpackIgnore: true */ modulePath);
    return loaded as T;
  } catch {
    return null;
  }
}

export function isCommercialModuleConfigured(): boolean {
  return isCommercialModuleEnabled();
}

export async function loadCommercialContainerModule(): Promise<{
  initializeCommercial: (request?: Request | null) => Promise<unknown>;
} | null> {
  if (!isCommercialModuleEnabled()) {
    return null;
  }

  return importOptionalCommercialModule(
    '../../../web-app-commercial/lib/container',
  );
}

export type CommercialPaddleProvider = new () => {
  verifyWebhookSignature: (body: string, signature: string) => boolean;
};

export async function loadPaddleProviderModule(): Promise<{
  PaddleProvider: CommercialPaddleProvider;
} | null> {
  if (!isCommercialModuleEnabled()) {
    return null;
  }

  return importOptionalCommercialModule(
    '../../../web-app-commercial/lib/payment/paddle-provider',
  );
}

export async function loadCommercialOrdersModule(): Promise<{
  isOrderProcessed: (...args: unknown[]) => Promise<boolean>;
  getOrder: (...args: unknown[]) => Promise<unknown>;
  updateOrderStatus: (...args: unknown[]) => Promise<unknown>;
} | null> {
  if (!isCommercialModuleEnabled()) {
    return null;
  }

  return importOptionalCommercialModule('../../../web-app-commercial/lib/orders/queries');
}

export async function loadCommercialCreditsModule(): Promise<{
  addPurchasedCredits: (...args: unknown[]) => Promise<unknown>;
} | null> {
  if (!isCommercialModuleEnabled()) {
    return null;
  }

  return importOptionalCommercialModule(
    '../../../web-app-commercial/lib/credits/add-purchased-credits',
  );
}
