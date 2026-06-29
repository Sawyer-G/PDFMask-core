'use client';

import { useState, useEffect, use } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  ArrowLeft,
  Download,
  FileBarChart,
  Trash2,
  Edit,
  Loader2,
  AlertCircle,
  Calendar,
  FileText,
  Shield,
  Clock,
} from 'lucide-react';
import { WorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar';
import { useWorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar-context';
import { AppFooter } from '@/components/AppFooter';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

type HistoryDetail = {
  id: string;
  fileName: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed';
  createdAt: string;
  updatedAt?: string;
  processedAt: string | null;
  pageCount: number | null;
  totalSensitiveCount: number;
  ruleName: string | null;
  hasRedactedFile?: boolean;
  canResumeEditing?: boolean;
  editorState?: any;
  parentHistoryId?: string | null;
  artifacts?: Array<{
    id: string;
    type: string;
    storageProvider: string;
    storageBucket: string;
    storagePath: string;
    fileSizeBytes: number | null;
    createdAt: string;
  }>;
};

export default function HistoryDetailPage({
  params,
}: {
  params: Promise<{ historyId: string }>;
}) {
  const resolvedParams = use(params);
  const { historyId } = resolvedParams;

  const [detail, setDetail] = useState<HistoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [editing, setEditing] = useState(false);

  const { sidebarWidth } = useWorkspaceSidebar();
  const router = useRouter();
  const { toast } = useToast();

  // 获取详情数据
  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/history/${historyId}`);

        if (response.status === 401) {
          toast({
            title: '需要登录',
            description: '请先登录后再查看详情',
            variant: 'destructive',
          });
          router.replace('/sign-in?from=/workspace/history');
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to fetch detail');
        }

        const data = await response.json() as { success: boolean; data?: HistoryDetail };
        if (data.success && data.data) {
          // 计算派生字段
          const detailData = {
            ...data.data,
            hasRedactedFile: data.data.artifacts?.some(art => art.type === 'redacted') ?? false,
            canResumeEditing: Boolean(data.data.editorState),
          };
          setDetail(detailData);
        } else {
          setError('记录不存在');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
        toast({
          title: '加载失败',
          description: '无法加载历史记录详情',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    void fetchDetail();
  }, [historyId, router, toast]);

  // 删除记录
  const handleDelete = async () => {
    // eslint-disable-next-line no-alert, no-restricted-globals
    if (!confirm('确定要删除这条记录吗？删除后将无法恢复。')) return;

    try {
      setDeleting(true);

      const response = await fetch(`/api/history/${historyId}`, {
        method: 'DELETE',
      });

      const data = await response.json() as { success: boolean; publicFacingMessage?: string };

      if (data.success) {
        toast({
          title: '删除成功',
          description: '历史记录已删除',
        });
        router.push('/workspace/history');
      } else {
        throw new Error(data.publicFacingMessage || '删除失败');
      }
    } catch (err) {
      toast({
        title: '删除失败',
        description: err instanceof Error ? err.message : '未知错误',
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  // 下载脱敏文件
  const handleDownload = async () => {
    // 防重复点击：如果正在下载，直接返回
    if (downloading) return;

    setDownloading(true);
    try {
      const response = await fetch(`/api/history/${historyId}/download`);
      if (response.status === 401) {
        toast({
          title: '需要登录',
          description: '请先登录后再下载文件',
          variant: 'destructive',
        });
        router.replace('/sign-in?from=/workspace/history');
        return;
      }
      const data = await response.json() as { success: boolean; data?: { downloadUrl?: string } };

      if (data.success && data.data?.downloadUrl) {
        window.open(data.data.downloadUrl, '_blank');
        toast({
          title: '下载成功',
          description: '文件已开始下载',
        });
      } else {
        throw new Error('无法获取下载链接');
      }
    } catch (err) {
      toast({
        title: '下载失败',
        description: err instanceof Error ? err.message : '未知错误',
        variant: 'destructive',
      });
    } finally {
      setDownloading(false);
    }
  };

  // 继续编辑（重新打开编辑器）
  const handleEdit = async () => {
    if (!detail) return;

    // 防重复点击：如果正在编辑，直接返回
    if (editing) return;

    setEditing(true);
    try {
        toast({
          title: '加载中',
          description: '正在从云端获取文件...',
        });

      // 继续编辑时应该加载原始文件（source），而不是脱敏后的文件（redacted）
      // 这样用户才能继续编辑脱敏框（添加、删除、修改）
      const response = await fetch(`/api/history/${historyId}/download?type=source`);
      if (response.status === 401) {
        toast({
          title: '需要登录',
          description: '请先登录后再继续编辑',
          variant: 'destructive',
        });
        router.replace('/sign-in?from=/workspace/history');
        return;
      }

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as {
          publicFacingMessage?: string;
        };
        throw new Error(errorData.publicFacingMessage || '无法获取文件下载链接');
      }

      const data = await response.json() as { success: boolean; data?: { downloadUrl?: string } };

      if (!data.success || !data.data?.downloadUrl) {
          throw new Error('无法获取文件下载链接');
        }

      // 检查存储提供商，优先使用 source artifact，如果没有则使用 redacted artifact
      const sourceArtifact = detail.artifacts?.find(art => art.type === 'source');
      const redactedArtifact = detail.artifacts?.find(art => art.type === 'redacted');
      const artifact = sourceArtifact || redactedArtifact;
      const isAliyunOSS = artifact?.storageProvider === 'aliyun';

      let blob: Blob;
      let usedFallback = false;
      if (isAliyunOSS) {
        // 阿里云 OSS 可能有 CORS 限制，直接使用代理下载
        const proxyResponse = await fetch(`/api/history/${historyId}/download?type=source&proxy=true`);
        if (!proxyResponse.ok) {
          throw new Error('无法获取文件，请稍后重试');
        }
        blob = await proxyResponse.blob();
        // 检查是否使用了 fallback
        usedFallback = proxyResponse.headers.get('X-Used-Fallback') === 'true';
      } else {
        // Google Cloud Storage，先尝试直接 fetch
        try {
          const fileResponse = await fetch(data.data.downloadUrl, {
            mode: 'cors',
            credentials: 'omit',
          });
          if (!fileResponse.ok) {
            throw new Error(`下载文件失败: ${fileResponse.statusText} (${fileResponse.status})`);
          }
          blob = await fileResponse.blob();
          // 检查是否使用了 fallback（通过检查 URL 或响应）
          // 注意：直接 fetch 时无法获取 fallback 信息，但我们可以通过检查是否有 source artifact 来判断
          usedFallback = !sourceArtifact;
        } catch (fetchError) {
          // 如果直接 fetch 失败，尝试通过代理下载
          console.warn('[handleEdit] Direct fetch failed, trying proxy:', fetchError);
          const proxyResponse = await fetch(`/api/history/${historyId}/download?type=source&proxy=true`);
          if (!proxyResponse.ok) {
            throw new Error('无法获取文件，请稍后重试');
          }
          blob = await proxyResponse.blob();
          usedFallback = proxyResponse.headers.get('X-Used-Fallback') === 'true';
        }
      }

      // 如果使用了 fallback（即加载的是脱敏后的文件），给用户提示
      if (usedFallback) {
        toast({
          title: '提示',
          description: '原始文件不可用，已加载脱敏后的文件。部分编辑功能可能受限。',
          variant: 'default',
        });
      }

        const reader = new FileReader();
        reader.onload = () => {
        try {
          const base64Data = reader.result as string;

          sessionStorage.setItem('pendingFile', JSON.stringify({
            name: detail.fileName,
            type: 'application/pdf',
            size: blob.size,
            lastModified: new Date(detail.createdAt).getTime(),
            data: base64Data,
            fromHistory: true,
            historyId,
            editorState: detail.editorState,
          }));

          toast({
            title: '文件加载完成',
            description: '正在打开编辑器...',
          });

          // 使用 replace 而不是 push，避免用户点击返回按钮回到详情页
          router.replace('/workspace/editor');
        } catch (err) {
          console.error('Failed to save file to sessionStorage:', err);
          toast({
            title: '保存失败',
            description: '无法保存文件数据，请稍后重试',
            variant: 'destructive',
          });
        }
        };

        reader.onerror = () => {
        toast({
          title: '文件读取失败',
          description: '暂时无法打开该文件，请稍后重试',
          variant: 'destructive',
        });
        };

        reader.readAsDataURL(blob);
    } catch (err) {
      console.error('Failed to load file for editing:', err);
      toast({
        title: '打开失败',
        description: err instanceof Error ? err.message : '无法打开编辑器',
        variant: 'destructive',
      });
    } finally {
      setEditing(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { text: string; className: string }> = {
      pending: { text: '待处理', className: 'bg-gray-100 text-gray-700' },
      processing: { text: '处理中', className: 'bg-blue-100 text-blue-700' },
      succeeded: { text: '已完成', className: 'bg-green-100 text-green-700' },
      failed: { text: '失败', className: 'bg-red-100 text-red-700' },
    };
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    const config = statusMap[status] || statusMap.succeeded;
    return (
      <span className={`px-3 py-1 rounded text-sm font-medium ${config.className}`}>
        {config.text}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col transition-colors">
      <div className="flex flex-1">
        <WorkspaceSidebar />

        <main
          className="flex-1 p-8 md:p-12 transition-all duration-300"
          style={{ marginLeft: `${sidebarWidth}px` }}
        >
          <div className="max-w-4xl mx-auto">
            {/* 返回按钮 */}
            <Button
              variant="ghost"
              onClick={() => router.push('/workspace/history')}
              className="mb-6 -ml-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回历史列表
            </Button>

            {/* Loading State */}
            {loading && (
              <Card className="p-12 border-2 border-border flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">加载中...</p>
                </div>
              </Card>
            )}

            {/* Error State */}
            {error && !loading && (
              <Card className="p-8 border-2 border-destructive bg-destructive/10">
                <div className="flex items-center gap-3 mb-4">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                  <h3 className="text-lg font-semibold text-destructive">加载失败</h3>
                </div>
                <p className="text-sm text-destructive mb-4">{error}</p>
                <Button variant="outline" onClick={() => router.push('/workspace/history')}>
                  返回列表
                </Button>
              </Card>
            )}

            {/* Detail Content */}
            {detail && !loading && !error && (
              <>
                {/* 文件信息卡片 */}
                <Card className="p-8 border-2 border-border mb-6">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <FileText className="h-6 w-6 text-muted-foreground" />
                        <h1 className="text-2xl font-bold text-foreground">{detail.fileName}</h1>
                      </div>
                      <div className="flex items-center gap-4 mt-4">
                        {getStatusBadge(detail.status)}
                        {detail.pageCount && (
                          <span className="text-sm text-muted-foreground">
                            📄 {detail.pageCount} 页
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 统计信息 */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                      <Shield className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-xs text-muted-foreground">敏感信息</p>
                        <p className="text-lg font-semibold">
                          {detail.totalSensitiveCount} 条
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                      <Calendar className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-xs text-muted-foreground">处理时间</p>
                        <p className="text-sm font-medium">
                          {detail.processedAt ? formatDate(detail.processedAt) : '-'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                      <Clock className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-xs text-muted-foreground">最后更新</p>
                        <p className="text-sm font-medium">
                          {detail.updatedAt ? formatDate(detail.updatedAt) : (detail.createdAt ? formatDate(detail.createdAt) : '-')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 规则信息 */}
                  {detail.ruleName && (
                    <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg mb-6">
                      <p className="text-sm text-blue-900 dark:text-blue-100">
                        <span className="font-semibold">使用规则：</span> {detail.ruleName}
                      </p>
                    </div>
                  )}

                  {/* 操作按钮 */}
                  <div className="flex flex-wrap gap-3">
                    <Button
                      onClick={handleDownload}
                      disabled={detail.status !== 'succeeded' || !detail.hasRedactedFile || downloading}
                      className="flex items-center gap-2"
                    >
                      {downloading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                      <Download className="h-4 w-4" />
                      )}
                      {downloading ? '下载中...' : '下载脱敏文件'}
                    </Button>

                    <Button
                      variant="outline"
                      onClick={handleEdit}
                      disabled={(!detail.canResumeEditing && !detail.hasRedactedFile) || editing}
                      className="flex items-center gap-2"
                    >
                      {editing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                      <Edit className="h-4 w-4" />
                      )}
                      {editing ? '加载中...' : '继续编辑'}
                    </Button>

                    <Button
                      variant="outline"
                      disabled
                      className="flex items-center gap-2"
                    >
                      <FileBarChart className="h-4 w-4" />
                      下载报告（开发中）
                    </Button>

                    <Button
                      variant="destructive"
                      onClick={handleDelete}
                      disabled={deleting}
                      className="flex items-center gap-2 ml-auto"
                    >
                      {deleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      删除记录
                    </Button>
                  </div>
                </Card>

                {/* 提示信息 */}
                <Card className="p-6 bg-muted/50">
                  <h3 className="font-semibold mb-3 text-foreground">💡 操作说明</h3>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li>• <strong>下载脱敏文件</strong>：下载已经处理好的文件</li>
                    <li>• <strong>继续编辑</strong>：在编辑器中重新打开此文件进行修改（会创建新的历史记录）</li>
                    <li>• <strong>下载报告</strong>：生成包含处理统计的详细报告（功能开发中）</li>
                    <li>• <strong>删除记录</strong>：永久删除此历史记录（无法恢复）</li>
                  </ul>
                </Card>
              </>
            )}
          </div>
        </main>
      </div>

      <AppFooter variant="simple" />
    </div>
  );
}
