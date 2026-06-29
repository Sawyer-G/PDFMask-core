# PDFredact API 文档

## 概述

PDFredact 项目使用 **Swagger/OpenAPI 3.0** 规范来管理和展示API文档。本文档说明了项目中API文档的实现方式和API端点的使用说明。

## 技术栈

- **Swagger UI Dist**: 通过CDN加载的交互式API文档界面
- **Next.js API Routes**: 后端API实现和Swagger规范生成
- **TypeScript**: 类型安全的API定义
- **OpenAPI 3.0**: API文档规范标准

## 项目结构

```
apps/web-app/
├── app/
│   ├── api/                       # API路由
│   │   ├── swagger/               # Swagger规范生成端点
│   │   │   └── route.ts           # 服务端Swagger规范定义
│   │   ├── analyze-image/        # 图片分析API
│   │   ├── health/                # 健康检查API
│   │   └── webhooks/stripe/       # Stripe Webhook
│   └── (main)/api-docs/          # API文档页面
│       └── page.tsx              # 客户端API文档展示页面
└── components/app-shell/header/
    └── links.tsx                  # 导航链接（包含API Docs）
```

## 实现方案

### 1. Swagger规范定义 (`app/api/swagger/route.ts`)

Swagger规范直接在服务端API路由中定义，避免文件系统依赖：

```typescript
// 服务端API路由，生成Swagger规范
import { NextResponse } from 'next/server';

// 直接定义Swagger规范对象
const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'PDFredact API',
    version: '1.0.0',
    description: 'PDF敏感信息处理API文档',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: '开发环境',
    },
  ],
  paths: {
    // API端点定义...
  },
};

export async function GET() {
  return NextResponse.json(swaggerSpec);
}
```

**注意**: 当前实现中，服务器URL硬编码为开发环境。生产环境需要根据实际情况更新。

### 2. API文档页面 (`app/(main)/api-docs/page.tsx`)

API文档页面使用iframe + CDN动态加载Swagger UI：

```typescript
'use client';

import { useEffect, useState } from 'react';

export default function ApiDocsPage() {
  const [swaggerSpec, setSwaggerSpec] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSwagger = async () => {
      // 动态加载Swagger UI CSS from CDN
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css';
      document.head.appendChild(link);
      
      // 从服务端API获取Swagger规范
      const response = await fetch('/api/swagger');
      const spec = await response.json();
      setSwaggerSpec(spec);
      setLoading(false);
    };

    loadSwagger();
  }, []);

  // 使用iframe + srcDoc方式渲染Swagger UI
  // ...
}
```

### 3. API路由中的JSDoc注释

虽然API路由文件中包含 `@swagger` JSDoc注释（如 `analyze-image/route.ts`），但当前实现**并未使用这些注释来自动生成规范**。Swagger规范是手动维护在 `app/api/swagger/route.ts` 中的。

**注意**: 如需实现从JSDoc注释自动生成，需要集成 `swagger-jsdoc` 工具并配置相应的解析逻辑。

## API端点

### 1. 图片分析 API

**端点**: `POST /api/analyze-image`

**功能**: 分析图片或PDF中的敏感信息。支持用户指定需要检测的敏感信息类别，系统会使用规则检测和AI模型识别匹配的敏感内容。

**请求参数**:
```json
{
  "imageUrl": "data:image/jpeg;base64,/9j/4AAQ...",
  "selectedCategories": ["name", "phone_number", "age"],
  "customCategories": ["学号", "工号"]
}
```

**参数说明**:
- `imageUrl` (必填): Base64编码的图片或PDF数据URL
- `selectedCategories` (可选): 用户选择的预定义敏感信息类别ID列表
  - 可选值：`name`（姓名）、`phone_number`（手机号）、`age`（年龄）、`gender`（性别）、`id_number`（身份证）、`email`（邮箱）、`address`（地址）、`date`（日期）、`bank_card`（银行卡）、`passport`（护照）
- `customCategories` (可选): 用户自定义的敏感信息类别名称列表

**响应示例**:
```json
{
  "success": true,
  "code": "200-success",
  "data": {
    "rectangles": [
      [
        {
          "text": "姓名",
          "boundingBox": {
            "x": 100,
            "y": 50,
            "width": 80,
            "height": 20
          },
          "sensitive": true,
          "labels": []
        },
        {
          "text": "张三",
          "boundingBox": {
            "x": 200,
            "y": 50,
            "width": 60,
            "height": 20
          },
          "sensitive": true,
          "labels": ["name"]
        },
        {
          "text": "13800138000",
          "boundingBox": {
            "x": 100,
            "y": 80,
            "width": 120,
            "height": 20
          },
          "sensitive": true,
          "labels": ["phone_number"]
        }
      ]
    ]
  }
}
```

### 2. 健康检查 API

**端点**: `GET /api/health`

**功能**: 检查服务状态和配置有效性

**响应示例**:
```json
{
  "success": true,
  "code": "200-success",
  "data": {
    "service": "PDFredact Web App",
    "version": "1.0.0",
    "region": "us-west-1",
    "isValid": true,
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

### 3. Stripe Webhook API

**端点**: `POST /api/webhooks/stripe`

**功能**: 处理Stripe支付相关的webhook事件

**请求头**:
- `Stripe-Signature`: Stripe签名验证头（必填）

## 数据模型

### ApiResponse
```typescript
{
  success: boolean;
  code: '200-success' | '400-bad-request' | '401-unauthorized' | '429-too-many-requests' | '500-internal-server-error';
  data?: object;                    // 成功时
  internalErrorCode?: string;       // 失败时
  publicFacingMessage?: string;    // 失败时
}
```

### AnalyzeImageRequest
```typescript
{
  imageUrl: string;  // Base64编码的图片或PDF数据URL（必填）
  selectedCategories?: string[];  // 用户选择的敏感信息类别ID列表（可选）
  customCategories?: string[];   // 用户自定义的敏感信息类别名称列表（可选）
}
```

### AnalyzeImageResponse
```typescript
{
  success: boolean;
  code: string;
  data: {
    rectangles: Rectangle[][];  // 按页组织的矩形框数组
  };
}
```

### Rectangle
```typescript
{
  text: string;                  // OCR识别的文本内容
  boundingBox: {
    x: number;                  // 矩形框左上角X坐标
    y: number;                  // 矩形框左上角Y坐标
    width: number;              // 矩形框宽度
    height: number;             // 矩形框高度
  };
  sensitive: boolean;           // 是否为敏感信息
  labels?: string[];           // 匹配到的敏感信息类别标签列表（如["name", "phone_number"]）
}
```

## 使用方法

### 1. 访问API文档

- **开发环境**: http://localhost:3000/api-docs
- **生产环境**: https://your-domain.example.com/api-docs（如已部署）

### 2. 获取Swagger规范JSON

- **开发环境**: http://localhost:3000/api/swagger
- **生产环境**: https://your-domain.example.com/api/swagger（如已部署）

### 3. 在代码中添加新的API文档

由于Swagger规范是手动维护的，添加新API文档需要：

1. 在 `app/api/swagger/route.ts` 中的 `swaggerSpec.paths` 对象中添加新的端点定义
2. 定义完整的请求/响应schema
3. 重新启动开发服务器
4. 访问 `/api-docs` 查看更新

### 4. 测试API

使用Swagger UI的"Try it out"功能：
1. 点击API端点展开详情
2. 点击"Try it out"按钮
3. 填写请求参数
4. 点击"Execute"执行请求
5. 查看响应结果

## 开发工作流程

### 添加新API端点

1. **创建API路由文件**: 在 `app/api/` 目录下创建新的路由文件，实现API逻辑

2. **在Swagger规范中添加端点定义**: 编辑 `app/api/swagger/route.ts`，在 `paths` 对象中添加：

```typescript
'/api/new-endpoint': {
  post: {
    summary: '新功能描述',
    description: '详细的功能说明',
    tags: ['Category'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['field1'],
            properties: {
              field1: {
                type: 'string',
                description: '字段描述',
              },
            },
          },
        },
      },
    },
    responses: {
      '200': {
        description: '成功响应',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: { type: 'boolean' },
                code: { type: 'string' },
                data: {
                  type: 'object',
                  // 定义响应数据结构
                },
              },
            },
          },
        },
      },
    },
  },
},
```

3. **更新服务器URL**（如需要）: 如果需要支持生产环境，在 `swaggerSpec.servers` 中添加生产环境URL

4. **重新启动开发服务器**: 修改后需要重启才能看到更新

5. **验证文档**: 访问 `/api-docs` 查看新端点是否正确显示

## 最佳实践

### 1. 规范编写

- 使用中文描述，便于团队理解
- 提供详细的参数说明和示例
- 包含完整的响应示例
- 标明所有可能的错误情况

### 2. 数据模型

- 保持与TypeScript类型定义一致
- 提供默认值和示例
- 保持命名一致性

### 3. 安全考虑

- 标明需要认证的端点
- 不在文档中暴露敏感信息（如密钥）
- 使用环境变量管理配置

### 4. 维护建议

- Swagger规范应与实际API实现保持同步
- 添加新API时及时更新文档
- 定期审查文档的准确性和完整性

## 与Postman集成

### 1. 导出OpenAPI规范

```bash
# 获取OpenAPI JSON规范
curl http://localhost:3000/api/swagger
```

### 2. 导入到Postman

1. 在Postman中选择"Import"
2. 选择"Link"选项
3. 输入OpenAPI规范URL: `http://localhost:3000/api/swagger`
4. 自动生成API集合

### 3. 环境配置

在Postman中配置环境变量：
- `base_url`: `http://localhost:3000` (开发) / `https://your-domain.example.com` (生产)
- `api_key`: JWT认证令牌（如需要）

## 部署注意事项

### 1. 生产环境配置

- 更新 `app/api/swagger/route.ts` 中的服务器URL，添加生产环境URL
- 确保API文档页面在生产环境中可访问（考虑是否需要认证）
- 配置适当的CORS策略（如需要）

### 2. 性能优化

- Swagger UI通过CDN加载，无需额外配置
- 考虑在生产环境中限制API文档的访问权限
- 实施适当的缓存策略

### 3. 安全性

- 生产环境可以考虑添加认证保护API文档页面
- 避免在文档中暴露内部API端点
- 定期审查文档内容，确保不泄露敏感信息

## 故障排除

### 1. 常见问题

**问题**: Swagger UI不显示
**解决**: 
- 检查 `/api/swagger` 端点是否正常返回JSON
- 检查浏览器控制台是否有错误
- 确认CDN资源可以正常加载

**问题**: API端点未显示
**解决**: 
- 检查 `app/api/swagger/route.ts` 中是否正确添加了端点定义
- 验证JSON格式是否正确
- 重新启动开发服务器

**问题**: 样式显示异常
**解决**: 
- 检查CDN链接是否可访问
- 清除浏览器缓存

### 2. 调试技巧

- 使用浏览器开发者工具检查网络请求
- 直接访问 `/api/swagger` 验证JSON格式是否正确
- 使用在线OpenAPI验证工具验证规范的有效性
- 检查控制台错误信息

## 实现说明

### 当前实现方式

当前实现采用了**手动维护Swagger规范**的方式：

1. **服务端定义**: Swagger规范直接定义在 `app/api/swagger/route.ts` 中
2. **客户端加载**: 通过HTTP请求从 `/api/swagger` 获取规范
3. **动态渲染**: 使用iframe + srcDoc方式嵌入Swagger UI，避免CSS冲突

### 技术优势

1. **无文件系统依赖**: 避免Next.js客户端组件无法访问文件系统的问题
2. **灵活维护**: 可以完全控制Swagger规范的结构和内容
3. **动态加载**: 客户端按需加载Swagger UI组件
4. **错误处理**: 完善的加载状态和错误处理机制
5. **响应式设计**: 支持移动端和桌面端访问

### 未来改进方向

1. **自动生成**: 考虑集成 `swagger-jsdoc`，从JSDoc注释自动生成规范
2. **类型同步**: 从TypeScript类型定义自动生成schema
3. **多环境支持**: 动态配置不同环境的服务器URL
4. **版本管理**: 支持API版本管理

## 总结

通过这种实现方案，PDFredact项目提供了：

1. **完整的API文档**: 所有API端点都有详细的文档说明
2. **交互式测试**: 用户可以直接在文档中测试API
3. **类型安全**: 使用TypeScript确保API定义的一致性
4. **易于维护**: 清晰的文档结构便于团队协作
5. **开发友好**: 完善的文档降低了API使用门槛

这种方案既满足了当前的开发需求，又为未来的扩展提供了良好的基础。
