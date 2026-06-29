/**
 * 商业功能接口定义（开源部分）
 * 
 * 本文件定义了商业功能的接口，但不包含实现。
 * 商业功能的实现位于 apps/web-app-commercial/ 目录中。
 */

import type { Database } from '@pdfredact/shared-types/database';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { NextResponse } from 'next/server';

// ==================== 类型定义 ====================

export type UserRegion = 'cn' | 'international';

export type PaymentProvider = 'paddle' | 'zpay' | 'stripe';

export interface Subscription {
  id: string;
  user_id: string;
  status: string;
  price_id: string;
  payment_provider?: PaymentProvider;
  external_subscription_id?: string;
  payment_method?: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end?: boolean;
  [key: string]: unknown;
}

export interface Product {
  name: string;
  price: number;
  description: string;
  mode: 'payment' | 'subscription' | 'setup';
  trialPeriodDays?: number;
  billingCycleDocumentPageLimit: number;
  // 多支付平台 Price IDs
  paddlePriceId?: string;
  zpayProductId?: string;
  stripePriceId?: string;
  // 其他限制配置
  maxPagesPerRequest?: number;
  maxFileSizeBytes?: number;
  maxDailyRequests?: number;
  historyRetentionDays?: number;
  pdfMetadataMarkingEnabled?: boolean;
  batchProcessingEnabled?: boolean;
  maxBatchFiles?: number;
  apiAccessEnabled?: boolean;
  prioritySupport?: boolean;
  teamCollaborationEnabled?: boolean;
}

export interface CheckoutSession {
  sessionId: string;
  url?: string;
}

export interface QuotaValidationResult {
  allowed: boolean;
  numPagesRemaining?: number;
  errorResponse?: NextResponse;
}

// ==================== 支付接口 ====================

export interface CreateCheckoutParams {
  priceId: string;
  userId: string;
  region?: UserRegion;
  /**
   * 支付类型
   * - 'subscription': 订阅支付（仅海外支付平台支持）
   * - 'payment': 一次性支付（所有支付平台支持）
   */
  paymentType?: 'subscription' | 'payment';
}

export interface PaymentProviderInterface {
  /**
   * 创建支付会话
   * 
   * @param params 支付参数
   * @returns 支付会话信息（包含 sessionId 或 url）
   * 
   * @throws 如果支付平台不支持请求的支付类型（如国内支付平台不支持订阅）
   */
  createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutSession>;
  
  /**
   * 创建客户门户URL（用于管理订阅）
   * 
   * @param userId 用户ID
   * @returns 客户门户URL
   * 
   * @throws 如果支付平台不支持客户门户（如国内支付平台）
   */
  createPortalUrl(userId: string): Promise<string>;
  
  /**
   * 验证 Webhook 签名
   */
  verifyWebhookSignature(payload: string, signature: string): boolean;
  
  /**
   * 处理 Webhook 事件
   */
  handleWebhookEvent(event: unknown): Promise<void>;
  
  /**
   * 检查支付平台是否支持指定的支付类型
   * 
   * @param paymentType 支付类型（'subscription' | 'payment'）
   * @returns 是否支持
   */
  supportsPaymentType(paymentType: 'subscription' | 'payment'): boolean;
}

// ==================== 订阅服务接口 ====================

export interface GetSubscriptionParams {
  userId: string;
  supabase: SupabaseClient<Database>;
}

export interface ValidateQuotaParams {
  userId: string;
  requestedPages: number;
  supabase: SupabaseClient<Database>;
  ipAddress?: string;
  deviceInfo?: unknown;
  domain?: string;
  request?: Request;
}

export interface SubscriptionServiceInterface {
  /**
   * 获取用户订阅信息
   */
  getSubscription(userId: string, supabase: SupabaseClient<Database>): Promise<{
    subscription: Subscription | null;
    subscriptionError?: Error;
  }>;
  
  /**
   * 根据订阅获取产品信息
   */
  getSubscribedProduct(subscription: Subscription | null): Product | undefined;
  
  /**
   * 创建 Stripe 客户门户 URL
   */
  createStripePortalUrl(userId: string): Promise<{ url: string | null }>;
}

export interface BillingServiceInterface {
  /**
   * 获取计费周期内已处理的页数
   */
  getPagesAlreadyRedactedForBillingPeriod(
    userId: string,
    subscription: Subscription,
    supabase: SupabaseClient<Database>
  ): Promise<{
    pagesAlreadyRedacted: number;
    limit: number;
    error?: Error;
  }>;
  
  /**
   * 验证页数配额
   */
  validatePageQuota(
    requestedNumPages: number,
    userId: string,
    ipAddress: string,
    supabase: SupabaseClient<Database>
  ): Promise<QuotaValidationResult>;
}

// ==================== 商业配置接口 ====================

export interface CommercialConfigInterface {
  /**
   * 获取所有产品配置
   */
  getProducts(): Product[];
  
  /**
   * 根据 Price ID 获取产品
   */
  getProductByPriceId(priceId: string, provider?: PaymentProvider): Product | undefined;
  
  /**
   * 根据产品名称获取产品
   */
  getProductByName(name: string): Product | undefined;
}

// ==================== 依赖注入容器 ====================

export interface CommercialContainer {
  payment: PaymentProviderInterface;
  subscription: SubscriptionServiceInterface;
  billing: BillingServiceInterface;
  config: CommercialConfigInterface;
}

