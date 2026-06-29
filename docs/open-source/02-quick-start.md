# 最小可运行部署指南

> 目标：在本地或单台服务器上跑通 **核心脱敏功能**（上传 → OCR/LLM → 编辑 → 导出），不依赖 Stripe/Paddle/Discord/PostHog。

## 方案选择

| 方案 | 适用场景 | 外部依赖 |
|------|----------|----------|
| **A. 本地 Mock LLM** | 快速体验 UI 与编辑流程 | Supabase（认证/历史可选） |
| **B. Global 完整链路** | 海外生产/测试 | Supabase + OpenAI + Google Cloud |
| **C. China 完整链路** | 国内生产/测试 | Supabase + 阿里云 OCR/OSS + LLM |

---

## 方案 A：最快体验（Mock LLM）

适合先验证前端编辑器与 PDF 导出，**不调用真实 OpenAI**。

### 1. 环境准备

```bash
pnpm install
cp apps/web-app/.env.example apps/web-app/.env.local
```

### 2. 最小 `.env.local`

```env
# 站点
NEXT_PUBLIC_SITE_BASE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=PDFMask
COMMERCIAL_MODULE_ENABLED=false

# 跳过真实 LLM（返回 mock 数据）
USE_MOCK_LLM=true

# Supabase（可用 Supabase CLI 本地实例，或云端免费项目）
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

# Google 占位（Mock 模式下部分路径仍可能校验，可填占位值）
GOOGLE_APPLICATION_CREDENTIALS=./dummy.json
GOOGLE_PROJECT_ID=local-dev
GOOGLE_PRIVATE_KEY_ID=local
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nLOCAL\n-----END PRIVATE KEY-----\n"
GOOGLE_CLIENT_EMAIL=local@local.iam.gserviceaccount.com
GOOGLE_CLIENT_ID=local
GOOGLE_CLIENT_X509_CERT_URL=https://example.com
GOOGLE_STORAGE_BUCKET_NAME=local-bucket

OPENAI_API_KEY=sk-local-placeholder
AI_PROMPT=Analyze: {{input}}

DEPLOYMENT_REGION=global
```

> 若不需要登录/历史记录，可暂时使用 `BYPASS_AUTH=true`（**仅限开发**，生产环境无效）。

### 3. 启动

```bash
pnpm dev:web
```

打开 [http://localhost:3000/workspace](http://localhost:3000/workspace) 上传文件。

---

## 方案 B：Global 生产级最小集

### 必需服务

1. **Supabase**：认证 + PostgreSQL
2. **OpenAI API**：敏感信息识别
3. **Google Cloud**：Vision OCR + Cloud Storage（文件持久化）

### 环境变量（核心）

```env
NEXT_PUBLIC_SITE_BASE_URL=https://your-domain.example.com
COMMERCIAL_MODULE_ENABLED=false
DEPLOYMENT_REGION=global

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

# OpenAI
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# Google Cloud（推荐用环境变量，勿提交 JSON 到 Git）
GOOGLE_PROJECT_ID=...
GOOGLE_CLIENT_EMAIL=...
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_STORAGE_BUCKET_NAME=...

AI_PROMPT=...
```

完整变量列表：[../deployment/02-environment-config.md](../deployment/02-environment-config.md)

### 数据库迁移

在 Supabase SQL Editor 依次执行：

1. `20250127072443_initial_tables.sql`
2. `20250128135820_documents_table.sql`
3. `20251118110000_history_tables.sql`

（积分/订单表 `20250129000000_*` 仅商业模块需要。）

### 构建与运行

```bash
pnpm install
pnpm build --filter=web-app
cd apps/web-app && pnpm start
```

生产环境推荐 PM2 + Nginx，见 [../deployment/01-deployment-guide.md](../deployment/01-deployment-guide.md)。

---

## 方案 C：China 区域

```env
DEPLOYMENT_REGION=china
COMMERCIAL_MODULE_ENABLED=false

# 阿里云 OCR
ALIYUN_OCR_ACCESS_KEY_ID=...
ALIYUN_OCR_ACCESS_KEY_SECRET=...
ALIYUN_OCR_ENDPOINT=ocr-api.cn-hangzhou.aliyuncs.com
ALIYUN_OCR_REGION=cn-hangzhou

# 阿里云 OSS
ALIYUN_OSS_ACCESS_KEY_ID=...
ALIYUN_OSS_ACCESS_KEY_SECRET=...
ALIYUN_OSS_BUCKET_NAME=...
ALIYUN_OSS_REGION=oss-cn-shanghai
```

Supabase + LLM 配置同方案 B。

---

## 可选功能（默认关闭）

| 功能 | 环境变量 | 说明 |
|------|----------|------|
| PostHog 分析 | `NEXT_PUBLIC_POSTHOG_KEY` | 留空即不启用 |
| Discord 通知 | `DISCORD_WEBHOOK_URL` | 留空即不发送 |
| 中美双站切换 | `NEXT_PUBLIC_CHINA/GLOBAL_REGION_URL` | 两者都配置才显示切换按钮 |
| 商业/SaaS | `COMMERCIAL_MODULE_ENABLED=true` + `web-app-commercial` | 闭源模块 |
| ICP 备案展示 | `NEXT_PUBLIC_ICP_FILING_NUMBER` | 仅中国大陆站点 |

---

## 验证清单

- [ ] 首页可访问
- [ ] `/workspace` 可上传 PDF/图片
- [ ] OCR/LLM 返回识别框（或 Mock 数据）
- [ ] 可导出脱敏后的 PDF
- [ ] 登录/注册正常（若启用 Supabase Auth）
- [ ] `/api/health` 返回正常（如有该路由）

---

## 常见问题

**Q: 启动报错缺少环境变量？**  
A: 参考 `apps/web-app/lib/config/region.ts` 的区域校验逻辑；Global 需 Google + Stripe 相关变量仅在启用对应功能时需要。开发时可先用 `USE_MOCK_LLM=true`。

**Q: 不需要支付功能但页面还有定价链接？**  
A: 设置 `COMMERCIAL_MODULE_ENABLED=false` 并重新构建。

**Q: 公开仓库要包含哪些目录？**  
A: 至少 `apps/web-app`、`packages/shared-types`、`docs`（排除 `docs/subscription/`）、根目录 `README.md`、`LICENSE`、`SECURITY.md`。不要包含 `web-app-commercial` 与任何 `.env.local`。

---

## 相关文档

- [01-phase1-private-repo-cleanup.md](./01-phase1-private-repo-cleanup.md) — 开源前安全与边界
- [../deployment/04-deployment-checklist.md](../deployment/04-deployment-checklist.md) — 生产检查清单
- [../deployment/05-supabase-dev-environment-setup.md](../deployment/05-supabase-dev-environment-setup.md) — Supabase 开发环境
