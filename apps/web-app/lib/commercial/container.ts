/**
 * 商业功能依赖注入容器（开源部分）
 * 
 * 本文件提供商业功能的依赖注入机制。
 * 商业功能的实现通过 setCommercialContainer 注入。
 */

import type { CommercialContainer } from './interfaces';

let commercialContainer: CommercialContainer | null = null;

/**
 * 设置商业功能容器
 * 由商业功能模块在初始化时调用
 */
export function setCommercialContainer(container: CommercialContainer): void {
  commercialContainer = container;
}

/**
 * 获取商业功能容器
 * 如果商业功能未启用，返回 null
 */
export function getCommercialContainer(): CommercialContainer | null {
  return commercialContainer;
}

/**
 * 检查商业功能是否已启用
 */
export function isCommercialEnabled(): boolean {
  return commercialContainer !== null;
}

/**
 * 获取支付提供者
 * 如果商业功能未启用，返回 null
 */
export function getPaymentProvider() {
  return commercialContainer?.payment ?? null;
}

/**
 * 获取订阅服务
 * 如果商业功能未启用，返回 null
 */
export function getSubscriptionService() {
  return commercialContainer?.subscription ?? null;
}

/**
 * 获取计费服务
 * 如果商业功能未启用，返回 null
 */
export function getBillingService() {
  return commercialContainer?.billing ?? null;
}

/**
 * 获取商业配置
 * 如果商业功能未启用，返回 null
 */
export function getCommercialConfig() {
  return commercialContainer?.config ?? null;
}

