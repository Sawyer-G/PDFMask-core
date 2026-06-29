'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { CONFIG } from '@/config';

export default function SettingsPage() {
  const { user, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-background transition-colors">
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">账户设置</h1>
          <p className="text-muted-foreground mt-2">查看当前登录账户信息。</p>
        </div>

        <Card className="p-6 bg-card border-border">
          <h2 className="text-xl font-semibold text-foreground mb-4">个人信息</h2>
          {isLoading ? (
            <p className="text-muted-foreground">加载中...</p>
          ) : user ? (
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">用户 ID</dt>
                <dd className="text-foreground font-mono break-all">{user.id}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">邮箱</dt>
                <dd className="text-foreground">{user.email ?? '未绑定邮箱'}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-muted-foreground">
              你尚未登录。请先{' '}
              <Link href="/sign-in" className="text-primary hover:underline">
                登录
              </Link>
              。
            </p>
          )}
        </Card>

        <Card className="p-6 bg-card border-border">
          <h2 className="text-xl font-semibold text-foreground mb-2">更多设置</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            通知、语言、主题等高级设置仍在开发中。自托管部署者可根据需要在 fork 中扩展此页面。
          </p>
          <p className="text-muted-foreground text-sm mt-4">
            需要帮助？请联系{' '}
            <Link href={`mailto:${CONFIG.support.email}`} className="text-primary hover:underline">
              {CONFIG.support.email}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
