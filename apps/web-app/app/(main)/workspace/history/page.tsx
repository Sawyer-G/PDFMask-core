'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Search, Calendar, Download, FileBarChart, Eye, Trash2, FileText, Loader2, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { WorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar';
import { useWorkspaceSidebar } from '@/app/(main)/workspace/_components/workspace-sidebar-context';
import { AppFooter } from '@/components/AppFooter';
import { useRouter } from 'next/navigation';
import { useHistory } from '@/hooks/use-history';

export default function HistoryPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const { sidebarWidth } = useWorkspaceSidebar();
  const router = useRouter();

  const {
    items: historyData,
    stats,
    loading,
    error,
    fetchHistory,
    deleteHistory,
    downloadRedactedFile,
    downloadingIds,
  } = useHistory();

  // 删除记录
  const handleDelete = async (id: string) => {
    // eslint-disable-next-line no-alert, no-restricted-globals
    if (!confirm('确定要删除这条记录吗？')) return;

    setDeleting(id);
    await deleteHistory(id);
    setDeleting(null);
  };

  // 查看详情
  const handleView = (id: string) => {
    router.push(`/workspace/history/${id}`);
  };

  // 搜索防抖
  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchHistory(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchHistory]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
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
      <span className={`px-2 py-1 rounded text-xs ${config.className}`}>
        {config.text}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col transition-colors">
      <div className="flex flex-1">
        {/* Sidebar */}
        <WorkspaceSidebar />

        {/* Main Content */}
        <main
          className="flex-1 p-8 md:p-12 transition-all duration-300"
          style={{ marginLeft: `${sidebarWidth}px` }}
        >
          <div className="max-w-6xl mx-auto">
            {/* Page Title */}
            <div className="mb-8">
              <div className="flex items-center justify-between">
                <div>
              <h1 className="text-4xl font-bold text-foreground mb-3">处理历史</h1>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    查看您处理过的所有文件及其相关信息
                  </p>
                </div>
              </div>
            </div>

            {/* Achievement Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Files Processed Card */}
              <Card className="p-8 border-2 border-border">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-lg font-bold text-muted-foreground mb-1">已累计处理文件</p>
                    <p className="text-4xl font-bold text-foreground">
                      {stats.totalFiles} <span className="text-2xl font-normal">份</span>
                    </p>
                  </div>
                </div>
              </Card>

              {/* Protected Items Card */}
              <Card className="p-8 border-2 border-border">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-lg font-bold text-muted-foreground mb-1">已成功保护</p>
                    <p className="text-4xl font-bold text-foreground">
                      {stats.totalEntities} <span className="text-2xl font-normal">条敏感信息</span>
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Search & Filters */}
            <Card className="p-6 mb-6 border-2 border-border">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Search Box */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="🔍 搜索文件名..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Date Filter - 预留 */}
                <Button
                  variant="outline"
                  className="flex items-center gap-2 whitespace-nowrap bg-transparent"
                  disabled
                >
                  <Calendar className="h-4 w-4" />
                  <span>📅 日期筛选</span>
                </Button>
              </div>
            </Card>

            {/* Error State */}
            {error && (
              <Card className="p-6 mb-6 border-2 border-destructive bg-destructive/10">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              </Card>
            )}

            {/* Loading State */}
            {loading && (
              <Card className="p-12 border-2 border-border flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">加载中...</p>
                </div>
              </Card>
            )}

            {/* Empty State */}
            {!loading && !error && historyData.length === 0 && (
              <Card className="p-12 border-2 border-border">
                <div className="flex flex-col items-center gap-3 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground" />
                  <h3 className="text-lg font-semibold text-foreground">暂无处理历史</h3>
                  <p className="text-sm text-muted-foreground">
                    {searchQuery ? '未找到匹配的文件' : '开始处理您的第一个文件吧'}
                  </p>
                </div>
              </Card>
            )}

            {/* File History Table */}
            {!loading && !error && historyData.length > 0 && (
            <Card className="border-2 border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted border-b border-border">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">文件名</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">状态</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">敏感信息</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">处理时间</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {historyData.map((item, index) => (
                      <tr key={item.id} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/50'}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <span className="text-sm font-medium text-foreground block">
                                  {item.file_name}
                                </span>
                                {item.num_pages && (
                                  <span className="text-xs text-muted-foreground">
                                    {item.num_pages} 页
                                  </span>
                                )}
                              </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                            {getStatusBadge(item.status)}
                        </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-muted-foreground">
                              {item.redacted_entity_count ?? '-'} 条
                            </span>
                          </td>
                        <td className="px-6 py-4">
                            <span className="text-sm text-muted-foreground">
                              {formatDate(item.created_at)}
                            </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                title="下载脱敏文件"
                                onClick={() => downloadRedactedFile(item.id, item.file_name)}
                                disabled={item.status !== 'succeeded' || downloadingIds.has(item.id)}
                              >
                              {downloadingIds.has(item.id) ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                              <Download className="h-4 w-4" />
                              )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                title="下载报告（开发中）"
                                disabled
                              >
                              <FileBarChart className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                title="查看详情"
                                onClick={() => handleView(item.id)}
                              >
                              <Eye className="h-4 w-4" />
                              </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-destructive hover:text-destructive/90"
                              title="删除"
                              onClick={() => handleDelete(item.id)}
                              disabled={deleting === item.id}
                            >
                                {deleting === item.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                              <Trash2 className="h-4 w-4" />
                                )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            )}
          </div>
        </main>
      </div>

      {/* Footer */}
      <AppFooter variant="simple" />
    </div>
  );
}
