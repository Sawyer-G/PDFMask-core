/**
 * Paddle Checkout 页面
 * 
 * 处理 Paddle 支付流程
 * 使用 Paddle.js 加载支付表单
 */

'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Script from 'next/script';
import Link from 'next/link';
import { isCommercialFeatureEnabled } from '@/lib/commercial/features';

export default function CheckoutPage() {
  if (!isCommercialFeatureEnabled()) {
    return <CheckoutUnavailable />;
  }

  return <PaddleCheckoutContent />;
}

function CheckoutUnavailable() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-bold">支付功能未启用</h1>
        <p className="mt-4 text-muted-foreground">
          当前部署未启用商业模块。如需订阅与支付，请配置 web-app-commercial 并设置 COMMERCIAL_MODULE_ENABLED=true。
        </p>
        <Link href="/" className="mt-6 inline-block text-primary hover:underline">
          返回首页
        </Link>
      </div>
    </div>
  );
}

function PaddleCheckoutContent() {
  const searchParams = useSearchParams();
  const transactionId = searchParams.get('_ptxn');
  const [paddleReady, setPaddleReady] = useState(false);
  const [paddleInitialized, setPaddleInitialized] = useState(false);
  const [checkoutOpened, setCheckoutOpened] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!transactionId) {
      setError('缺少交易 ID');
      return;
    }

    const paddleEnvironment = process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT || 'sandbox';
    const paddleClientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;

    if (!paddleClientToken) {
      setError('Paddle 配置错误：缺少客户端 Token。请在 .env.local 中配置 NEXT_PUBLIC_PADDLE_CLIENT_TOKEN');
      return;
    }

    // 等待 Paddle.js 加载完成
    if (!paddleReady) {
      console.log('[Checkout] Waiting for Paddle.js to load...');
      return;
    }

    // 检查 window.Paddle 是否完全加载
    // @ts-expect-error - Paddle.js 类型定义可能不完整
    if (typeof window === 'undefined' || !window.Paddle) {
      console.warn('[Checkout] window.Paddle not available');
      return;
    }

    // 检查 Paddle 的方法是否可用
    // @ts-expect-error
    if (!window.Paddle.Environment || !window.Paddle.Initialize || !window.Paddle.Checkout) {
      console.warn('[Checkout] Paddle API not fully available');
      return;
    }

    // 初始化 Paddle（只初始化一次）
    if (!paddleInitialized) {
      try {
        console.log('[Checkout] Initializing Paddle...');
        // 1. 设置环境
        // @ts-expect-error
        window.Paddle.Environment.set(paddleEnvironment === 'production' ? 'live' : 'sandbox');

        // 2. 初始化 Paddle
        // @ts-expect-error
        window.Paddle.Initialize({
          token: paddleClientToken,
        });

        console.log('[Checkout] Paddle initialized successfully');
        setPaddleInitialized(true);
      } catch (err) {
        console.error('[Checkout] Error initializing Paddle:', err);
        setError('初始化支付失败，请重试');
      }
      return;
    }

    // 打开 checkout（只打开一次）
    if (!checkoutOpened) {
      setTimeout(() => {
        try {
          console.log('[Checkout] Opening checkout with transaction ID:', transactionId);
          // @ts-expect-error
          if (window.Paddle?.Checkout?.open) {
            // @ts-expect-error
            window.Paddle.Checkout.open({
              transactionId: transactionId,
              settings: {
                displayMode: 'overlay', // 使用 overlay 模式
                theme: 'light',
                locale: 'en',
              },
            });
            console.log('[Checkout] Checkout opened successfully');
            setCheckoutOpened(true);
          } else {
            console.error('[Checkout] Paddle.Checkout.open not available');
            setError('支付功能未就绪，请刷新页面重试');
          }
        } catch (checkoutErr) {
          console.error('[Checkout] Error opening checkout:', checkoutErr);
          setError('打开支付表单失败，请重试');
        }
      }, 1000); // 等待 1 秒确保初始化完成
    }
  }, [transactionId, paddleReady, paddleInitialized, checkoutOpened]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">支付错误</h1>
          <p className="mt-4 text-gray-600">{error}</p>
          <a
            href="/plans"
            className="mt-6 inline-block rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            返回定价页面
          </a>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* 加载 Paddle.js */}
      <Script
        src="https://cdn.paddle.com/paddle/v2/paddle.js"
        strategy="afterInteractive"
        onLoad={() => {
          console.log('[Checkout] Paddle.js script loaded');
          // 等待 Paddle.js 完全初始化
          setTimeout(() => {
            // @ts-expect-error
            if (typeof window !== 'undefined' && window.Paddle) {
              console.log('[Checkout] window.Paddle is available');
              // @ts-expect-error
              if (window.Paddle.Environment && window.Paddle.Initialize && window.Paddle.Checkout) {
                console.log('[Checkout] Paddle API is ready');
                setPaddleReady(true);
              } else {
                console.warn('[Checkout] Paddle API not fully ready, retrying...');
                setTimeout(() => setPaddleReady(true), 500);
              }
            } else {
              console.warn('[Checkout] Paddle.js loaded but window.Paddle not available');
              setError('Paddle.js 加载失败，请刷新页面重试');
            }
          }, 300);
        }}
        onError={() => {
          console.error('[Checkout] Failed to load Paddle.js');
          setError('无法加载 Paddle.js，请检查网络连接');
        }}
      />

      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-3xl font-bold text-gray-900">完成支付</h1>
            <p className="mt-2 text-gray-600">正在加载支付表单...</p>
          </div>

          {!paddleReady && !error && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                <p className="text-gray-600">正在加载 Paddle.js...</p>
              </div>
            </div>
          )}

          {paddleReady && !paddleInitialized && !error && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                <p className="text-gray-600">正在初始化支付系统...</p>
              </div>
            </div>
          )}

          {paddleInitialized && !checkoutOpened && !error && (
            <div className="text-center py-12">
              <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
              <p className="text-gray-600">正在打开支付表单...</p>
            </div>
          )}

          {checkoutOpened && !error && (
            <div className="text-center py-12">
              <p className="text-gray-600">支付表单已打开，请完成支付</p>
            </div>
          )}

          <div className="mt-6 text-center text-sm text-gray-500">
            <p>安全支付由 Paddle 提供</p>
          </div>
        </div>
      </div>
    </>
  );
}
