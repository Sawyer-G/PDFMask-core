'use client';

import { type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { WorkspaceSidebarProvider } from './workspace-sidebar-context';
import { useAuth } from '@/contexts/AuthContext';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';

const SIGN_IN_ROUTE = '/sign-in';
const WORKSPACE_ROOT = '/workspace';
const RELAUNCH_SIGN_IN = `${SIGN_IN_ROUTE}?from=${encodeURIComponent(WORKSPACE_ROOT)}`;

export function WorkspaceLayoutClient({ children }: { children: ReactNode }) {
  return (
    <WorkspaceSidebarProvider>
      <WorkspaceAccessBoundary>{children}</WorkspaceAccessBoundary>
    </WorkspaceSidebarProvider>
  );
}

function WorkspaceAccessBoundary({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 text-center text-muted-foreground">
        <Spinner className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm">正在加载您的工作区...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-lg border border-border bg-card rounded-2xl shadow-sm p-10 text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <LogIn className="h-8 w-8 text-foreground" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-foreground">需要重新登录</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              您的会话已失效或在其他设备退出。请重新登录以继续使用 PDFMask 工作区的全部功能。
            </p>
          </div>
          <Button className="w-full" onClick={() => router.replace(RELAUNCH_SIGN_IN)}>
            返回登录
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
