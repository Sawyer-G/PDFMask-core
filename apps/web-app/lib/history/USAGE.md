# 历史记录功能使用指南

## 快速开始

### 1. 启动应用

```bash
cd apps/web-app
pnpm dev
```

### 2. 测试本地存储功能

访问测试页面：**http://localhost:3000/workspace/history/test**

点击按钮添加测试数据，然后访问历史记录页面查看效果。

### 3. 查看历史记录

访问：**http://localhost:3000/workspace/history**

- 如果未登录：自动使用本地存储模式，页面会显示 "📦 本地存储模式 - 数据仅保存在当前浏览器"
- 如果已登录：使用云端存储，数据存储在 Supabase 数据库中

## 功能特性

### ✅ 已实现

1. **自动模式切换**
   - 未登录：自动使用 localStorage
   - 已登录：自动使用数据库存储
   - 无缝切换，用户无感知

2. **完整的 CRUD 操作**
   - 查看历史记录列表
   - 搜索历史记录
   - 删除历史记录
   - 下载脱敏文件
   - 查看统计信息

3. **统计信息**
   - 累计处理文件数
   - 累计保护的敏感信息数

4. **友好的用户体验**
   - 加载状态显示
   - 错误提示
   - 空状态提示
   - 搜索防抖

### 🚧 待实现

1. **历史详情页**
   - `/workspace/history/[id]/page.tsx`
   - 显示文件的详细处理信息
   - 支持继续编辑

2. **文件处理集成**
   - 在文件处理完成后自动创建历史记录
   - 将脱敏后的文件保存到历史记录

3. **报告下载**
   - 生成处理报告（PDF/Excel）
   - 包含处理统计和敏感信息位置

4. **数据迁移**
   - 用户登录后，将本地数据迁移到云端

5. **高级功能**
   - 批量删除
   - 按状态筛选
   - 按日期范围筛选
   - 导出历史记录

## 核心文件说明

### Backend (API)

| 文件 | 说明 |
|------|------|
| `app/api/history/route.ts` | 列表查询 & 创建记录 |
| `app/api/history/stats/route.ts` | 统计信息 |
| `app/api/history/[historyId]/route.ts` | 单条记录的 CRUD |
| `app/api/history/[historyId]/download/route.ts` | 文件下载 |
| `app/api/history/[historyId]/report/route.ts` | 报告下载（待实现） |
| `app/api/auth/session/route.ts` | 认证检查 |

### Frontend

| 文件 | 说明 |
|------|------|
| `app/(main)/workspace/history/page.tsx` | 历史记录列表页 |
| `app/(main)/workspace/history/test/page.tsx` | 测试工具页 |
| `hooks/use-history.ts` | 统一的历史记录管理 Hook |

### Storage Layer

| 文件 | 说明 |
|------|------|
| `lib/history/local-storage.ts` | 本地存储逻辑 |
| `lib/history/storage.ts` | 云端存储逻辑（GCS/OSS）|
| `lib/history/dev-auth.ts` | 开发环境认证绕过 |

### Database

| 文件 | 说明 |
|------|------|
| `supabase/migrations/20251118110000_history_tables.sql` | 数据库迁移文件 |

## 工作流程

### 未登录用户

```
用户操作 → useHistory Hook → 本地存储 (localStorage)
                               ↓
                          页面展示数据
```

### 已登录用户

```
用户操作 → useHistory Hook → API 请求 → Supabase 数据库
                               ↓
                          页面展示数据
```

## 开发调试

### 1. 查看本地存储数据

打开浏览器控制台：

```javascript
// 查看历史记录
console.log(JSON.parse(localStorage.getItem('pdfredact_history')));

// 查看统计信息
console.log(JSON.parse(localStorage.getItem('pdfredact_history_stats')));

// 清空数据
localStorage.removeItem('pdfredact_history');
localStorage.removeItem('pdfredact_history_stats');
```

### 2. 测试认证状态切换

```javascript
// 模拟未登录状态（清除 cookie）
document.cookie.split(";").forEach(c => {
  document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
});
location.reload();
```

### 3. 使用开发绕过测试数据库

在 `.env.local` 中设置：

```bash
BYPASS_AUTH=true
```

然后可以不登录直接测试数据库功能。

### 4. 查看 API 日志

```bash
# 查看所有 API 请求
cd apps/web-app
pnpm dev | grep "api-history"
```

## 常见问题

### Q1: 为什么我的数据没有保存？

**A**: 检查以下几点：
1. 浏览器是否禁用了 localStorage
2. 是否在隐私模式下（数据不会持久化）
3. localStorage 是否已满（通常限制 5-10MB）
4. 浏览器控制台是否有错误信息

### Q2: 如何清空测试数据？

**A**: 三种方式：
1. 访问 `/workspace/history/test` 点击"清空所有数据"
2. 在列表页逐条删除
3. 浏览器控制台执行：
   ```javascript
   localStorage.removeItem('pdfredact_history');
   localStorage.removeItem('pdfredact_history_stats');
   location.reload();
   ```

### Q3: 本地存储和云端存储有什么区别？

**A**: 

| 特性 | 本地存储 | 云端存储 |
|------|---------|---------|
| 存储位置 | 浏览器 localStorage | Supabase 数据库 |
| 是否需要登录 | 否 | 是 |
| 跨设备同步 | 否 | 是 |
| 数据持久性 | 清除缓存后丢失 | 永久保存 |
| 存储容量 | 5-10MB | 几乎无限 |
| 隐私性 | 较低（本地文件） | 高（RLS 保护）|

### Q4: 登录后本地数据会怎样？

**A**: 目前本地数据和云端数据是独立的。未来会提供迁移功能，让用户选择是否将本地数据上传到云端。

### Q5: 如何在文件处理完成后自动创建历史记录？

**A**: 在文件处理的回调中调用：

```typescript
import { useHistory } from '@/hooks/use-history';

function MyComponent() {
  const { addHistory } = useHistory();
  
  const onProcessComplete = (result) => {
    // 如果是本地存储模式，会自动添加记录
    addHistory({
      file_name: result.fileName,
      status: 'succeeded',
      processed_at: new Date().toISOString(),
      num_pages: result.pageCount,
      redacted_entity_count: result.entityCount,
      rule_name: result.ruleName,
      redacted_file_data: result.redactedFileBase64,
    });
    
    // 如果是云端存储模式，需要调用 API
    if (isAuthenticated) {
      await fetch('/api/history', {
        method: 'POST',
        body: JSON.stringify({
          fileName: result.fileName,
          // ...
        }),
      });
    }
  };
}
```

## 下一步开发建议

### 优先级 P0（必须）

1. ✅ 完成历史详情页
2. ✅ 集成文件处理流程（自动创建历史记录）
3. ✅ 完善错误处理

### 优先级 P1（重要）

1. 实现数据迁移功能
2. 添加批量操作（批量删除、导出）
3. 实现报告生成和下载
4. 添加筛选功能（按状态、日期）

### 优先级 P2（优化）

1. 使用 IndexedDB 替代 localStorage（支持更大文件）
2. 添加数据压缩
3. 实现离线支持（Service Worker）
4. 添加数据加密
5. 实现自动清理过期数据

## 性能优化建议

1. **虚拟滚动**：当历史记录超过 100 条时，使用虚拟滚动
2. **分页加载**：API 已支持分页，前端可以实现无限滚动
3. **图片懒加载**：如果添加了缩略图，使用懒加载
4. **防抖/节流**：搜索输入已实现防抖，其他操作也可以考虑

## 安全注意事项

1. **本地存储安全**
   - 不要在本地存储中保存敏感的原始文件
   - 考虑实现本地加密
   - 在共用电脑上提醒用户风险

2. **API 安全**
   - 所有 API 都有认证检查
   - 使用 RLS 保护数据库
   - 文件下载使用临时签名 URL

3. **文件存储安全**
   - 使用 GCS/OSS 的访问控制
   - 签名 URL 设置过期时间
   - 定期清理未使用的文件

## 监控和分析

建议添加以下监控指标：

1. **使用量统计**
   - 本地存储 vs 云端存储的使用比例
   - 平均每个用户的历史记录数
   - 存储空间使用情况

2. **性能指标**
   - 页面加载时间
   - API 响应时间
   - 文件下载速度

3. **用户行为**
   - 搜索使用频率
   - 删除率
   - 下载率

## 参考资源

- [Supabase 文档](https://supabase.com/docs)
- [localStorage API](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- [IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [React Hooks 最佳实践](https://react.dev/reference/react)

