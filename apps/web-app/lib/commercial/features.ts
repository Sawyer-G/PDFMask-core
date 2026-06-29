/**
 * 客户端/服务端均可用的商业功能开关。
 * 通过 next.config.mjs 将 COMMERCIAL_MODULE_ENABLED 映射到 NEXT_PUBLIC_*。
 */
export function isCommercialFeatureEnabled(): boolean {
  return process.env.NEXT_PUBLIC_COMMERCIAL_MODULE_ENABLED !== 'false';
}
