# 历史记录功能 - 本地存储方案

## 功能概述

历史记录功能支持两种存储模式：

1. **云端存储（已登录用户）**：数据存储在 Supabase 数据库中，支持跨设备同步
2. **本地存储（未登录用户）**：数据存储在浏览器 localStorage 中，仅在当前浏览器可用

系统会自动检测用户登录状态，并选择合适的存储方式。

## 文件结构

```
lib/history/
├── local-storage.ts          # 本地存储核心逻辑
├── storage.ts                # 云端存储逻辑（GCS/Aliyun OSS）
├── dev-auth.ts               # 开发环境认证绕过
├── test-local-history.ts     # 测试工具
└── README.md                 # 本文档

hooks/
└── use-history.ts            # 统一的历史记录管理 Hook

app/(main)/workspace/history/
├── page.tsx                  # 历史记录列表页面
└── test/page.tsx            # 测试工具页面
```

## 使用方法

### 1. 在组件中使用

```typescript
import { useHistory } from '@/hooks/use-history';

function MyComponent() {
  const {
    items,              // 历史记录列表
    stats,              // 统计信息 { totalFiles, totalEntities }
    loading,            // 加载状态
    error,              // 错误信息
    isAuthenticated,    // 是否已登录（null=未知, true=已登录, false=未登录）
    fetchHistory,       // 获取历史记录 (searchQuery?: string) => Promise<void>
    deleteHistory,      // 删除记录 (id: string) => Promise<boolean>
    downloadRedactedFile, // 下载文件 (id: string, fileName: string) => Promise<void>
    addHistory,         // 添加记录（仅本地存储）
  } = useHistory();

  // 使用数据
  return (
    <div>
      {isAuthenticated === false && (
        <p>📦 本地存储模式 - 数据仅保存在当前浏览器</p>
      )}
      <p>总文件数: {stats.totalFiles}</p>
      <p>总敏感信息数: {stats.totalEntities}</p>
      {/* ... */}
    </div>
  );
}
```

### 2. 直接使用本地存储 API

```typescript
import {
  getLocalHistory,
  addLocalHistoryItem,
  deleteLocalHistoryItem,
  getLocalHistoryStats,
  clearLocalHistory,
} from '@/lib/history/local-storage';

// 获取所有记录
const items = getLocalHistory();

// 添加新记录
const newItem = addLocalHistoryItem({
  file_name: 'test.pdf',
  status: 'succeeded',
  processed_at: new Date().toISOString(),
  num_pages: 5,
  redacted_entity_count: 12,
  rule_name: '身份证号码',
  redacted_file_data: 'data:application/pdf;base64,...',
});

// 删除记录
deleteLocalHistoryItem(itemId);

// 获取统计
const stats = getLocalHistoryStats();

// 清空所有数据
clearLocalHistory();
```

## 测试功能

### 方式 1：使用测试页面（推荐）

1. 访问 `http://localhost:3000/workspace/history/test`
2. 点击"添加测试数据"按钮生成模拟记录
3. 点击"查看历史记录页面"查看效果

### 方式 2：浏览器控制台

```javascript
// 打开浏览器控制台，执行以下代码：

// 查看当前数据
console.log('历史记录:', localStorage.getItem('pdfredact_history'));
console.log('统计信息:', localStorage.getItem('pdfredact_history_stats'));

// 手动添加测试数据
localStorage.setItem('pdfredact_history', JSON.stringify([
  {
    id: 'local_test_1',
    file_name: '测试文件.pdf',
    status: 'succeeded',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    processed_at: new Date().toISOString(),
    num_pages: 5,
    redacted_entity_count: 12,
    rule_name: '身份证号码',
  }
]));

// 设置统计信息
localStorage.setItem('pdfredact_history_stats', JSON.stringify({
  totalFiles: 1,
  totalEntities: 12,
}));

// 刷新页面查看效果
location.reload();
```

## 数据结构

### LocalHistoryItem

```typescript
type LocalHistoryItem = {
  id: string;                          // 唯一标识（格式：local_timestamp_random）
  file_name: string;                   // 文件名
  status: 'pending' | 'processing' | 'succeeded' | 'failed';
  created_at: string;                  // 创建时间（ISO 8601）
  updated_at: string;                  // 更新时间（ISO 8601）
  processed_at: string;                // 处理时间（ISO 8601）
  num_pages: number | null;            // 页数
  redacted_entity_count: number | null; // 脱敏的敏感信息数量
  rule_name: string | null;            // 使用的规则名称
  redacted_file_data?: string;         // 脱敏文件的 base64 数据（可选）
  source_file_data?: string;           // 原始文件的 base64 数据（可选）
  editor_state?: any;                  // 编辑器状态（可选）
};
```

### LocalHistoryStats

```typescript
type LocalHistoryStats = {
  totalFiles: number;      // 总文件数
  totalEntities: number;   // 总敏感信息数
};
```

## 存储空间管理

### localStorage 限制

- 大多数浏览器的 localStorage 限制为 5-10 MB
- 存储 base64 文件会占用大量空间
- 建议：仅存储小文件的完整数据，大文件只存储元数据

### 检查存储大小

```typescript
import { getLocalStorageSize } from '@/lib/history/local-storage';

const sizeInKB = getLocalStorageSize();
console.log(`当前使用: ${sizeInKB.toFixed(2)} KB`);
```

### 优化建议

1. **限制存储数量**：只保留最近的 50-100 条记录
2. **不存储大文件**：对于超过 1MB 的文件，不存储 base64 数据
3. **定期清理**：提供"清理过期记录"功能
4. **引导登录**：在存储空间不足时提示用户登录使用云端存储

## 从本地存储迁移到云端

当用户从未登录状态登录后，可以提供迁移功能：

```typescript
// 迁移逻辑示例（待实现）
async function migrateLocalToCloud() {
  const localItems = getLocalHistory();
  
  for (const item of localItems) {
    // 调用 POST /api/history 将本地记录上传到云端
    await fetch('/api/history', {
      method: 'POST',
      body: JSON.stringify({
        fileName: item.file_name,
        status: item.status,
        // ... 其他字段
      }),
    });
  }
  
  // 迁移完成后清空本地存储
  clearLocalHistory();
}
```

## 注意事项

1. **隐私安全**
   - 本地存储的数据未加密，存在被他人访问的风险
   - 不建议在共用电脑上使用本地存储模式
   - 建议用户登录以使用更安全的云端存储

2. **数据持久性**
   - 清除浏览器缓存会导致数据丢失
   - 浏览器隐私模式下的数据在关闭窗口后会丢失
   - 建议定期提醒用户备份重要数据

3. **跨浏览器**
   - 本地存储数据不能跨浏览器共享
   - 需要登录才能实现多设备同步

4. **性能考虑**
   - localStorage 是同步 API，大量数据操作可能阻塞主线程
   - 考虑使用 IndexedDB 存储大文件（未来优化）

## 开发环境配置

### 绕过认证测试数据库功能

在 `.env.local` 中设置：

```bash
BYPASS_AUTH=true
```

这样可以在不登录的情况下测试数据库存储功能。

### 禁用开发绕过

生产环境请确保 `BYPASS_AUTH` 未设置或设置为 `false`。

## 未来优化方向

1. **IndexedDB 支持**：存储大文件和复杂数据结构
2. **压缩存储**：减少存储空间占用
3. **自动清理**：定期清理过期或失败的记录
4. **离线支持**：Service Worker + 同步队列
5. **数据加密**：本地存储数据加密保护
6. **迁移向导**：用户登录后自动提示迁移本地数据

## 相关 API

### 后端 API（已登录用户）

- `GET /api/history` - 获取历史记录列表
- `POST /api/history` - 创建新记录
- `GET /api/history/stats` - 获取统计信息
- `GET /api/history/:id` - 获取单条记录详情
- `PATCH /api/history/:id` - 更新记录
- `DELETE /api/history/:id` - 删除记录（软删除）
- `GET /api/history/:id/download` - 获取文件下载链接
- `GET /api/history/:id/report` - 获取报告（待开发）

### 认证检查 API

- `GET /api/auth/session` - 检查用户会话状态

## 故障排查

### 问题：数据无法保存

1. 检查浏览器是否禁用了 localStorage
2. 检查存储空间是否已满
3. 检查浏览器控制台是否有错误

### 问题：页面显示"需要登录"

1. 确认 `useHistory` Hook 正确处理了 `isAuthenticated === false` 的情况
2. 检查 `/api/auth/session` 接口是否正常返回
3. 清除浏览器缓存后重试

### 问题：切换到登录状态后仍显示本地数据

1. 刷新页面，让 Hook 重新检查认证状态
2. 检查浏览器控制台网络请求，确认 API 调用正常

## 联系与支持

如有问题，请查看：
- 项目文档：`docs/` 目录
- API 文档：访问 `/api/swagger` 查看 Swagger 文档

