# 临时方案：快速测试历史记录功能

由于当前登录功能尚未完善，建议采用以下最简单的方式进行测试：

## 方案：在前端临时移除 401 检查

修改 `/apps/web-app/app/(main)/workspace/history/page.tsx`：

```typescript
// 临时注释掉 401 检查，直接使用模拟数据测试UI
const fetchHistory = async () => {
  try {
    setLoading(true);
    setError(null);
    
    // 临时：使用模拟数据
    setTimeout(() => {
      setHistoryData([
        {
          id: '1',
          file_name: '测试文件.pdf',
          status: 'completed',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          num_pages: 5,
          redacted_entity_count: 12,
        },
      ]);
      setLoading(false);
    }, 500);
    return;
    
    // 原有逻辑...
  } catch (err) {
    //...
  }
};
```

这样可以快速测试前端UI和交互逻辑，等登录功能完善后再连接真实API。

