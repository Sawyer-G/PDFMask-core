import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

type HistoryItem = {
  id: string;
  file_name: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed';
  created_at: string;
  updated_at: string;
  num_pages: number | null;
  redacted_entity_count: number | null;
};

type HistoryStats = {
  totalFiles: number;
  totalEntities: number;
};

const SIGN_IN_ROUTE = '/sign-in?from=/workspace/history';

export const useHistory = () => {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [stats, setStats] = useState<HistoryStats>({ totalFiles: 0, totalEntities: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const downloadingRef = useRef<Set<string>>(new Set()); // 使用 ref 进行防重复检查
  const router = useRouter();
  const { toast } = useToast();
  const { user, isLoading: authLoading } = useAuth();

  // 获取历史记录列表
  const fetchHistory = useCallback(async (searchQuery?: string) => {
    setLoading(true);
    setError(null);

    try {
      if (!user) {
        setItems([]);
        setLoading(false);
        return;
      }

      const params = new URLSearchParams();
      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const response = await fetch(`/api/history?${params.toString()}`);

      if (response.status === 401) {
        router.replace(SIGN_IN_ROUTE);
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch history');
      }

      const data = await response.json() as { success: boolean; data?: { items: HistoryItem[] } };
      setItems(data.data?.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      toast({
        title: '加载失败',
        description: '无法加载历史记录，请稍后重试',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, router, toast]);

  // 获取统计信息
  const fetchStats = useCallback(async () => {
    try {
      if (!user) {
        setStats({ totalFiles: 0, totalEntities: 0 });
        return;
      }

      const response = await fetch('/api/history/stats');

      if (response.status === 401) {
        router.replace(SIGN_IN_ROUTE);
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch stats');
      }

      const data = await response.json() as { success: boolean; data?: HistoryStats };
      setStats(data.data || { totalFiles: 0, totalEntities: 0 });
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, [user, router]);

  // 删除历史记录
  const deleteHistory = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const response = await fetch(`/api/history/${id}`, {
          method: 'DELETE',
        });

        if (response.status === 401) {
          toast({
            title: '需要登录',
            description: '请先登录后再进行操作',
            variant: 'destructive',
          });
          router.replace(SIGN_IN_ROUTE);
          return false;
        }

        if (!response.ok) {
          throw new Error('Failed to delete history');
        }

        setItems(prev => prev.filter(item => item.id !== id));
        await fetchStats(); // 更新统计信息

        toast({
          title: '删除成功',
          description: '历史记录已删除',
        });

        return true;
      } catch (err) {
        toast({
          title: '删除失败',
          description: err instanceof Error ? err.message : '未知错误',
          variant: 'destructive',
        });
        return false;
      }
    },
    [toast, fetchStats, router]
  );

  // 下载脱敏文件
  const downloadRedactedFile = useCallback(
    async (id: string, fileName: string) => {
      // 防重复点击：使用 ref 检查是否正在下载
      if (downloadingRef.current.has(id)) {
        return;
      }

      // 更新 ref 和 state
      downloadingRef.current.add(id);
      setDownloadingIds(new Set(downloadingRef.current));

      try {
        const response = await fetch(`/api/history/${id}/download`);

        if (response.status === 401) {
          toast({
            title: '需要登录',
            description: '请先登录后再下载文件',
            variant: 'destructive',
          });
          router.replace(SIGN_IN_ROUTE);
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to get download URL');
        }

        const data = await response.json() as { success: boolean; data?: { signedUrl?: string } };
        const downloadUrl = data.data?.signedUrl;

        if (!downloadUrl) {
          throw new Error('No download URL returned');
        }

        // 触发下载
        window.open(downloadUrl, '_blank');

        toast({
          title: '下载成功',
          description: '文件已开始下载',
        });
      } catch (err) {
        toast({
          title: '下载失败',
          description: err instanceof Error ? err.message : '未知错误',
          variant: 'destructive',
        });
      } finally {
        // 更新 ref 和 state
        downloadingRef.current.delete(id);
        setDownloadingIds(new Set(downloadingRef.current));
      }
    },
    [toast, router]
  );

  // 当认证状态确定后，加载数据
  useEffect(() => {
    if (!authLoading && user) {
      void fetchHistory();
      void fetchStats();
    }
    if (!authLoading && !user) {
      setItems([]);
      setStats({ totalFiles: 0, totalEntities: 0 });
    }
  }, [authLoading, user, fetchHistory, fetchStats]);

  return {
    items,
    stats,
    loading,
    error,
    fetchHistory,
    fetchStats,
    deleteHistory,
    downloadRedactedFile,
    downloadingIds,
  };
};
