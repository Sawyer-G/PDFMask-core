'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CONFIG } from '@/config';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('正在验证...');

  useEffect(() => {
    const checkStatus = () => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const hashError = hashParams.get('error') || hashParams.get('error_description');
      const queryError = searchParams.get('error') || searchParams.get('error_description');

      if (hashError || queryError) {
        setStatus('error');
        setMessage((hashError || queryError) ?? '验证失败，请重试');
        return;
      }

      // Supabase 邮件验证大多包含 type/token_hash 参数，只要没有错误就视为成功
      const type = searchParams.get('type');
      const tokenHash = searchParams.get('token_hash');

      if (type && tokenHash) {
        setStatus('success');
        setMessage('邮箱已验证成功，请返回登录页继续使用服务。');
      } else {
        // 没有附带参数，但也没有错误，给出中性提示
        setStatus('success');
        setMessage('操作已完成，如未自动登录请返回登录页继续。');
      }
    };

    checkStatus();
  }, [searchParams]);

  const statusConfig = {
    loading: {
      title: '验证中',
      description: message,
      icon: Loader2,
      iconClass: 'text-primary',
      iconBg: 'bg-primary/10',
      actions: (
        <Button disabled className="w-full">
          正在处理...
        </Button>
      ),
    },
    success: {
      title: '验证成功',
      description: message,
      icon: CheckCircle,
      iconClass: 'text-green-600',
      iconBg: 'bg-green-100 dark:bg-green-500/10',
      actions: (
        <Button onClick={() => router.push('/sign-in')} className="w-full">
          返回登录
        </Button>
      ),
    },
    error: {
      title: '验证失败',
      description: message,
      icon: AlertCircle,
      iconClass: 'text-red-600',
      iconBg: 'bg-red-100 dark:bg-red-500/10',
      actions: (
        <div className="flex flex-col gap-3">
          <Button onClick={() => router.push('/sign-in')} className="w-full">
            返回登录
          </Button>
          <Button variant="outline" onClick={() => router.push('/sign-up')} className="w-full">
            重新注册
          </Button>
        </div>
      ),
    },
  } as const;

  const Icon = statusConfig[status].icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link href="/" className="flex items-center">
            <Logo height={40} />
            <span className="text-2xl font-bold text-foreground">{CONFIG.site.name}</span>
          </Link>
        </div>

        <Card className="border border-border shadow-sm">
          <CardHeader className="text-center space-y-4">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${statusConfig[status].iconBg}`}
            >
              <Icon
                className={`h-8 w-8 ${statusConfig[status].iconClass} ${status === 'loading' ? 'animate-spin' : ''}`}
              />
            </div>
            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold text-foreground">{statusConfig[status].title}</CardTitle>
              <CardDescription className="text-base text-muted-foreground">
                {statusConfig[status].description}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-0">{statusConfig[status].actions}</CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
          <div className="w-full max-w-md">
            <div className="flex justify-center mb-8">
              <Link href="/" className="flex items-center">
                <Logo height={40} />
                <span className="text-2xl font-bold text-foreground">{CONFIG.site.name}</span>
              </Link>
            </div>
            <Card className="border border-border shadow-sm">
              <CardHeader className="text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Loader2 className="h-8 w-8 text-primary animate-spin" />
                </div>
                <div className="space-y-2">
                  <CardTitle className="text-2xl font-bold text-foreground">验证中</CardTitle>
                  <CardDescription className="text-base text-muted-foreground">正在加载...</CardDescription>
                </div>
              </CardHeader>
            </Card>
          </div>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
