# 历史记录与编辑器集成计划

## 当前状态

✅ **已完成的功能**：
1. 历史记录的数据库表结构（`file_process_history`, `file_process_artifacts`）
2. 历史记录的完整 API（列表、详情、统计、删除、下载）
3. 本地存储实现（`local-storage.ts`）
4. 统一的历史记录 Hook（`use-history.ts`）
5. 历史记录列表页面（`/workspace/history`）
6. 历史记录详情页面（`/workspace/history/[id]`）
7. 测试工具页面（`/workspace/history/test`）

❌ **未完成的功能**：
1. **编辑器与历史记录的集成**（关键！）
2. 文件处理状态的实时更新
3. 继续编辑功能的完整实现
4. 报告生成和下载

## 集成流程设计

### 理想的处理流程

```
1. 用户上传文件 → 编辑器加载
2. 用户点击"应用脱敏" → 立即创建历史记录（status: 'processing'）
3. 开始 AI 处理 → 定期更新进度
4. 处理完成 → 更新历史记录（status: 'succeeded'）
5. 保存脱敏文件和原始文件到存储
6. 用户可以下载或继续编辑
```

### 数据流图

```
┌─────────────┐
│  用户上传   │
│   文件      │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│  Editor 组件        │
│  - loadFile()       │
└──────┬──────────────┘
       │
       ▼ 用户点击"应用脱敏"
┌─────────────────────┐
│  onAnalyzeImage()   │
│  1. 创建历史记录     │  ──────► 本地存储 / API
│     status: processing│
│  2. 调用 AI API      │
│  3. 更新编辑器状态   │
└──────┬──────────────┘
       │
       ▼ AI 处理完成
┌─────────────────────┐
│  onAnalysisComplete │
│  1. 更新历史记录     │  ──────► 本地存储 / API
│     status: succeeded│
│  2. 保存文件数据     │
│  3. 更新统计信息     │
└─────────────────────┘
```

## 实现步骤

### 第 1 步：修改 Editor 组件

在 `components/editor/index.tsx` 中：

#### 1.1 导入历史记录相关函数

```typescript
import { addLocalHistoryItem } from '@/lib/history/local-storage';
```

#### 1.2 添加状态管理

```typescript
const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);
const [processingStartTime, setProcessingStartTime] = useState<Date | null>(null);
```

#### 1.3 修改 `onAnalyzeImage` 函数

```typescript
const onAnalyzeImage = async () => {
  if (isAnalyzing || !pdfUrl) return;
  setIsAnalyzing(true);
  
  // 1. 立即创建历史记录（status: 'processing'）
  const historyItem = addLocalHistoryItem({
    file_name: pdfFile?.name || 'document.pdf',
    status: 'processing',
    processed_at: new Date().toISOString(),
    num_pages: numberOfPages,
    redacted_entity_count: 0, // 初始值
    rule_name: '自定义规则', // 根据实际选择的规则
    // 暂不保存文件数据，避免占用过多空间
  });
  
  setCurrentHistoryId(historyItem.id);
  setProcessingStartTime(new Date());
  
  try {
    // 2. 调用 AI API 进行分析
    const { updatedBoxes } = await analyzeImage({
      file: pdfUrl,
      currentPageIndex,
      customCategories: analysisOptions?.customCategories,
      selectedCategories: analysisOptions?.selectedCategories,
    });
    
    // 3. 分析成功后更新历史记录
    if (updatedBoxes && updatedBoxes.length > 0) {
      const totalEntities = updatedBoxes.reduce(
        (sum, page) => sum + page.length,
        0
      );
      
      // 计算处理时间
      const processingTime = processingStartTime 
        ? (new Date().getTime() - processingStartTime.getTime()) / 1000
        : 0;
      
      // 更新本地存储记录
      updateLocalHistoryItem(historyItem.id, {
        status: 'succeeded',
        redacted_entity_count: totalEntities,
        // 可选：保存编辑器状态，支持继续编辑
        editor_state: {
          boxes: updatedBoxes,
          currentPage: currentPageIndex,
          processingTime,
        },
        // 可选：保存脱敏后的文件（base64）
        redacted_file_data: pdfUrl, // 需要获取脱敏后的 PDF
      });
      
      notifications.show({
        message: `脱敏完成！已保存到历史记录`,
        color: 'green',
      });
    }
  } catch (error) {
    // 4. 处理失败时更新状态
    updateLocalHistoryItem(historyItem.id, {
      status: 'failed',
    });
    
    notifications.show({
      title: 'Error',
      message: 'Analysis failed',
      color: 'red',
    });
  } finally {
    setIsAnalyzing(false);
  }
};
```

### 第 2 步：创建辅助函数

创建 `lib/history/editor-integration.ts`：

```typescript
import { addLocalHistoryItem, updateLocalHistoryItem } from './local-storage';

/**
 * 开始文件处理，创建历史记录
 */
export const startFileProcessing = (params: {
  fileName: string;
  numPages: number;
  ruleName?: string;
}) => {
  const historyItem = addLocalHistoryItem({
    file_name: params.fileName,
    status: 'processing',
    processed_at: new Date().toISOString(),
    num_pages: params.numPages,
    redacted_entity_count: 0,
    rule_name: params.ruleName || null,
  });
  
  return historyItem.id;
};

/**
 * 处理完成，更新历史记录
 */
export const completeFileProcessing = (params: {
  historyId: string;
  success: boolean;
  redactedEntityCount?: number;
  editorState?: any;
  redactedFileData?: string;
  sourceFileData?: string;
}) => {
  updateLocalHistoryItem(params.historyId, {
    status: params.success ? 'succeeded' : 'failed',
    redacted_entity_count: params.redactedEntityCount || 0,
    editor_state: params.editorState,
    redacted_file_data: params.redactedFileData,
    source_file_data: params.sourceFileData,
  });
};

/**
 * 更新处理进度
 */
export const updateProcessingProgress = (params: {
  historyId: string;
  currentProgress: number;
  metadata?: any;
}) => {
  // 可以在 metadata 中存储进度信息
  updateLocalHistoryItem(params.historyId, {
    metadata: {
      progress: params.currentProgress,
      ...params.metadata,
    },
  });
};
```

### 第 3 步：支持已登录用户（API 调用）

当用户已登录时，使用 API 而不是本地存储：

```typescript
// 检查用户是否已登录
const checkAuth = async () => {
  try {
    const response = await fetch('/api/auth/session');
    return response.ok;
  } catch {
    return false;
  }
};

// 创建历史记录（API 版本）
const createHistoryAPI = async (params: any) => {
  const response = await fetch('/api/history', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: params.fileName,
      status: 'processing',
      pageCount: params.numPages,
      ruleName: params.ruleName,
      processedAt: new Date().toISOString(),
      totalSensitiveCount: 0,
    }),
  });
  
  const data = await response.json();
  return data.data?.historyId;
};

// 更新历史记录（API 版本）
const updateHistoryAPI = async (historyId: string, updates: any) => {
  await fetch(`/api/history/${historyId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
};
```

### 第 4 步：完整的集成示例

```typescript
// 在 Editor 组件中
const onAnalyzeImage = async () => {
  if (isAnalyzing || !pdfUrl) return;
  setIsAnalyzing(true);
  
  // 检查认证状态
  const isAuthenticated = await checkAuth();
  
  // 创建历史记录
  let historyId: string;
  if (isAuthenticated) {
    historyId = await createHistoryAPI({
      fileName: pdfFile?.name || 'document.pdf',
      numPages: numberOfPages,
      ruleName: getSelectedRuleName(),
    });
  } else {
    historyId = startFileProcessing({
      fileName: pdfFile?.name || 'document.pdf',
      numPages: numberOfPages,
      ruleName: getSelectedRuleName(),
    });
  }
  
  setCurrentHistoryId(historyId);
  
  try {
    // AI 处理
    const result = await analyzeImage({...});
    
    // 处理成功，更新历史记录
    const updates = {
      status: 'succeeded',
      totalSensitiveCount: calculateTotalEntities(result.updatedBoxes),
      editorState: {
        boxes: result.updatedBoxes,
        currentPage: currentPageIndex,
      },
    };
    
    if (isAuthenticated) {
      await updateHistoryAPI(historyId, updates);
    } else {
      completeFileProcessing({
        historyId,
        success: true,
        redactedEntityCount: updates.totalSensitiveCount,
        editorState: updates.editorState,
      });
    }
    
    notifications.show({
      message: '脱敏完成！已保存到历史记录',
      color: 'green',
    });
    
  } catch (error) {
    // 处理失败
    if (isAuthenticated) {
      await updateHistoryAPI(historyId, { status: 'failed' });
    } else {
      completeFileProcessing({ historyId, success: false });
    }
    
    notifications.show({
      title: 'Error',
      message: 'Analysis failed',
      color: 'red',
    });
  } finally {
    setIsAnalyzing(false);
  }
};
```

## 测试流程

### 测试场景 1：基本流程

1. 访问 `/workspace/editor`
2. 上传一个 PDF 文件
3. 选择脱敏规则
4. 点击"应用脱敏"
5. 等待处理完成
6. 访问 `/workspace/history` 查看是否有新记录
7. 记录状态应为 `succeeded`
8. 点击"下载"按钮测试文件下载
9. 点击"查看详情"测试详情页

### 测试场景 2：处理失败

1. 模拟 API 错误（断网或修改 API 返回错误）
2. 上传文件并点击"应用脱敏"
3. 访问 `/workspace/history`
4. 记录状态应为 `failed`

### 测试场景 3：继续编辑

1. 在历史记录详情页点击"继续编辑"
2. 应跳转到编辑器并加载原文件
3. 如果保存了 `editor_state`，应恢复之前的脱敏框
4. 重新处理会创建新的历史记录

### 测试场景 4：本地存储 vs 云端存储

1. **未登录状态**：
   - 处理文件后查看历史记录
   - 应看到 "📦 本地存储模式" 提示
   - 关闭浏览器后重新打开，数据应仍在

2. **已登录状态**：
   - 处理文件后查看历史记录
   - 不应看到本地存储提示
   - 切换设备后应能看到相同的历史记录

## 当前可以测试的功能

虽然还没有集成，但你现在可以测试：

### 1. 使用测试页面添加模拟数据

访问 `/workspace/history/test`，点击按钮添加测试数据，然后：

- 查看历史列表（`/workspace/history`）
- 查看详情页（点击"查看详情"）
- 测试搜索功能
- 测试删除功能
- 查看统计信息更新

### 2. 手动模拟完整流程

在浏览器控制台执行：

```javascript
// 1. 导入函数（需要在有相应模块的页面）
// 或直接操作 localStorage

// 2. 创建一条 processing 记录
const processingItem = {
  id: `local_${Date.now()}_test`,
  file_name: '测试文档.pdf',
  status: 'processing',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  processed_at: new Date().toISOString(),
  num_pages: 5,
  redacted_entity_count: 0,
  rule_name: '身份证号码',
};

// 3. 保存到 localStorage
let items = JSON.parse(localStorage.getItem('pdfredact_history') || '[]');
items.unshift(processingItem);
localStorage.setItem('pdfredact_history', JSON.stringify(items));

// 4. 刷新页面查看 processing 状态
location.reload();

// 5. 几秒后更新为 succeeded
setTimeout(() => {
  let items = JSON.parse(localStorage.getItem('pdfredact_history') || '[]');
  items[0].status = 'succeeded';
  items[0].redacted_entity_count = 15;
  items[0].updated_at = new Date().toISOString();
  localStorage.setItem('pdfredact_history', JSON.stringify(items));
  location.reload();
}, 5000);
```

## 下一步工作

### 优先级 P0（立即完成）

1. ✅ 创建 `lib/history/editor-integration.ts` 辅助函数
2. ✅ 修改 Editor 组件，在 `onAnalyzeImage` 中创建历史记录
3. ✅ 处理完成后更新历史记录状态
4. ✅ 测试完整流程

### 优先级 P1（本周完成）

1. 支持保存脱敏后的文件（base64 或上传到存储）
2. 实现"继续编辑"功能（恢复 editor_state）
3. 添加处理进度显示
4. 优化错误处理

### 优先级 P2（后续优化）

1. 长时间处理的后台任务支持
2. 处理队列管理
3. 批量处理功能
4. 报告生成

## 注意事项

1. **文件大小限制**
   - 本地存储：建议不要保存超过 2MB 的文件
   - 云端存储：通过 OSS/GCS 存储，几乎无限制

2. **性能考虑**
   - 大文件处理时，考虑分块上传
   - 使用 Web Worker 处理 base64 转换
   - 添加处理进度条

3. **数据一致性**
   - 确保 `status` 字段始终正确更新
   - 处理异常情况（浏览器崩溃、网络中断）
   - 添加重试机制

## 相关文件

- `components/editor/index.tsx` - 编辑器主组件
- `lib/history/local-storage.ts` - 本地存储逻辑
- `lib/history/editor-integration.ts` - 集成辅助函数（待创建）
- `hooks/use-history.ts` - 历史记录 Hook
- `app/(main)/workspace/history/page.tsx` - 历史列表页
- `app/(main)/workspace/history/[historyId]/page.tsx` - 详情页

