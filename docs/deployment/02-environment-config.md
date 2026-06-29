# 环境变量配置指南

本文档详细说明项目所需的环境变量配置，包括 China 和 Global 两个部署区域。

## 目录

- [部署区域配置](#部署区域配置)
- [China 环境配置](#china-环境配置)
- [Global 环境配置](#global-环境配置)
- [通用配置](#通用配置)
- [配置验证](#配置验证)
- [常见问题](#常见问题)

---

## 部署区域配置

### 必需配置

```env
# 部署区域（必须）
DEPLOYMENT_REGION=china  # 或 global

# 区域名称和时区（可选，有默认值）
REGION_NAME=China        # 或 Global
REGION_TIMEZONE=Asia/Shanghai  # 或 UTC
```

### 区域切换 URL 配置

```env
# 区域切换功能（用于前端切换）
NEXT_PUBLIC_CHINA_REGION_URL=https://your-domain.example.com
NEXT_PUBLIC_GLOBAL_REGION_URL=https://your-global-domain.example.com
```

**说明：** 这两个 URL 用于前端区域切换功能，必须同时配置才能启用切换按钮。

---

## China 环境配置

### 1. 基础配置

```env
DEPLOYMENT_REGION=china
REGION_NAME=China
REGION_TIMEZONE=Asia/Shanghai
NEXT_PUBLIC_SITE_BASE_URL=https://your-domain.example.com
NODE_ENV=production
```

### 2. Supabase 配置（必需）

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. 阿里云 OCR 配置（必需）

```env
ALIYUN_OCR_ACCESS_KEY_ID=your-access-key-id
ALIYUN_OCR_ACCESS_KEY_SECRET=your-access-key-secret
ALIYUN_OCR_ENDPOINT=ocr.cn-shanghai.aliyuncs.com
ALIYUN_OCR_REGION=cn-shanghai
```

**获取方式：**
1. 登录阿里云控制台
2. 进入「对象存储 OSS」或「智能媒体管理」
3. 创建 AccessKey
4. 开通 OCR 服务

### 4. 阿里云 OSS 配置（必需）

```env
ALIYUN_OSS_ACCESS_KEY_ID=your-access-key-id
ALIYUN_OSS_ACCESS_KEY_SECRET=your-access-key-secret
ALIYUN_OSS_REGION=cn-shanghai
ALIYUN_OSS_BUCKET_NAME=your-bucket-name
ALIYUN_OSS_ENDPOINT=oss-cn-shanghai.aliyuncs.com
```

**获取方式：**
1. 登录阿里云控制台
2. 进入「对象存储 OSS」
3. 创建 Bucket（选择区域：华东1-上海）
4. 获取 AccessKey（与 OCR 可以共用）

### 5. AI 服务配置

**文心一言（推荐）**

```env
BAIDU_WENXIN_API_KEY=your-api-key
BAIDU_WENXIN_SECRET_KEY=your-secret-key
```

**获取方式：**
1. 访问百度智能云
2. 开通文心一言服务
3. 创建应用获取 API Key 和 Secret Key

**OpenAI（可选，China 环境可能无法访问）**

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

### 6. 其他配置

```env
AI_PROMPT=你的 AI 提示词内容
USE_MOCK_LLM=false
```

---

## Global 环境配置

### 1. 基础配置

```env
DEPLOYMENT_REGION=global
REGION_NAME=Global
REGION_TIMEZONE=UTC
NEXT_PUBLIC_SITE_BASE_URL=https://your-global-domain.example.com
NODE_ENV=production
```

### 2. Supabase 配置（必需）

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Google Cloud 配置（必需）

```env
GOOGLE_APPLICATION_CREDENTIALS=./path/to/google-credentials.json
GOOGLE_PROJECT_ID=your-project-id
GOOGLE_PRIVATE_KEY_ID=your-private-key-id
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_X509_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/...
GOOGLE_STORAGE_BUCKET_NAME=your-bucket-name
```

### 4. OpenAI 配置（必需）

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

### 5. Stripe 配置（如需要支付功能）

```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PRICE_ID_PLUS=price_...
NEXT_PUBLIC_STRIPE_PRICE_ID_PRO=price_...
NEXT_PUBLIC_STRIPE_PRICE_ID_BUSINESS=price_...
```

---

## 通用配置

以下配置在两个区域都可以使用：

### Google OAuth（可选）

```env
NEXT_PUBLIC_GOOGLE_AUTH_CLIENT_ID=your-client-id
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=your-secret
NEXT_PUBLIC_GOOGLE_AUTH_CALLBACK_URL=https://your-domain.com/auth/callback
```

### PostHog 分析（可选）

```env
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

### Discord Webhook（可选）

```env
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
```

---

## 配置验证

部署后，检查环境变量是否正确加载：

```bash
# 查看 PM2 环境变量
pm2 env pdfmask-web

# 查看应用日志
pm2 logs pdfmask-web | grep -i "DEPLOYMENT_REGION"
```

应用启动时会输出配置信息：

```
🚀 启动配置检查...
🌍 部署区域: China (china)
🕐 时区: Asia/Shanghai
🔧 服务配置:
   ocr: Aliyun OCR
   storage: Aliyun OSS
   ai: Wenxin
   payment: Alipay/WeChat Pay
   notification: DingTalk
✅ 环境变量配置验证通过
```

---

## 常见问题

### 1. 环境变量未生效

- 确保 `.env.production` 文件在正确位置：`apps/web-app/.env.production`
- 重启 PM2：`pm2 restart pdfmask-web`
- 检查文件格式：确保没有语法错误

### 2. 阿里云服务无法访问（China 环境）

- 检查 AccessKey 是否正确
- 检查 Bucket 区域是否匹配（推荐：华东1-上海）
- 检查 OSS Bucket 的访问权限设置

### 3. OCR 服务报错（China 环境）

- 确认已开通阿里云 OCR 服务
- 检查 AccessKey 权限是否包含 OCR 服务
- 检查 Endpoint 和 Region 是否正确

### 4. Google Cloud 服务无法访问（Global 环境）

- 检查服务账号密钥文件路径是否正确
- 确认服务账号有足够的权限
- 检查 Google Cloud 项目是否正确配置

### 5. 区域切换功能不显示

- 检查是否配置了 `NEXT_PUBLIC_CHINA_REGION_URL` 和 `NEXT_PUBLIC_GLOBAL_REGION_URL`
- 确保两个 URL 都已正确配置
- 重启应用后检查

---

## 环境变量文件位置

### 开发环境

```bash
apps/web-app/.env.local
```

### 生产环境

```bash
apps/web-app/.env.production
```

---

**最后更新：** 2024-12-06  
**参考文档：** `docs/deployment/01-deployment-guide.md`

