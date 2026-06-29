# 私有仓库开源前清理（阶段 1）

> 本文档记录开源前在私有仓库中已完成的安全清理，以及仍需人工执行的步骤。

## 已完成的代码变更

### 1. 移除 GCP 服务账号密钥文件

- 已删除：`apps/web-app/pdfmask-0c25ba181afd.json`
- 已更新 `.gitignore`，忽略常见凭据文件：
  - `*-credentials.json`
  - `*service-account*.json`
  - `pdfmask-*.json`
  - `*.pem` / `*.p12`

### 2. 清理 `.env.example`

- 所有 Key / Webhook / Price ID 已替换为通用占位符
- 移除生产域名 `pdfmask.cn` / `pdfmask.com`，改为 `your-*-domain.example.com`
- 新增可配置品牌字段：`NEXT_PUBLIC_SUPPORT_EMAIL`、`NEXT_PUBLIC_GITHUB_REPO_URL` 等
- 新增 `COMMERCIAL_MODULE_ENABLED` 开关
- 新增 `DAILY_REQUEST_LIMIT` 环境变量

### 3. 移除硬编码敏感/个人信息

- `config.ts`：移除 Supabase 生产项目 ID 注释
- `config.ts`：支持邮箱、GitHub、社交链接改为环境变量
- `dev-auth.ts`：生产环境强制禁用 `BYPASS_AUTH`

### 4. 商业模块边界（Stub 方案）

开源部分（`apps/web-app`）与商业部分（`apps/web-app-commercial`）通过以下机制解耦：

| 文件 | 作用 |
|------|------|
| `lib/commercial/interfaces.ts` | 商业功能接口定义（开源） |
| `lib/commercial/container.ts` | 依赖注入容器（开源） |
| `lib/commercial/loader.ts` | 动态加载商业模块，不存在时返回 `null` |
| `lib/commercial/bootstrap.ts` | 启动时尝试初始化商业模块 |
| `web-app-commercial/lib/container.ts` | 商业实现，调用 `setCommercialContainer()` |

**运行模式：**

| 场景 | 行为 |
|------|------|
| 有 `web-app-commercial` 且 `COMMERCIAL_MODULE_ENABLED=true` | 完整 SaaS 功能（支付、订阅、积分） |
| 无商业模块或 `COMMERCIAL_MODULE_ENABLED=false` | 纯开源模式，免费配额逻辑仍可用 |
| Paddle Webhook 无商业模块 | 返回 `503 Commercial module not available` |

**纯开源自部署：**

```bash
# .env.local
COMMERCIAL_MODULE_ENABLED=false
```

## ⚠️ 仍需人工执行（重要）

### 轮换 GCP 密钥

删除文件 **不能** 消除 Git 历史中的泄露风险。请立即：

1. 登录 [Google Cloud Console](https://console.cloud.google.com/) → IAM → Service Accounts
2. 找到 `pdfmask@pdfmask.iam.gserviceaccount.com`（或对应账号）
3. **删除/禁用** 密钥 ID `0c25ba181afd8232edca4252c81b11058364cb1b`
4. **创建新密钥**，仅保存在本地 `.env.local` 或密钥管理系统中
5. 检查 GCP 审计日志，确认是否有异常 API 调用

### 检查其他可能泄露的服务

若 `.env.example` 中旧值曾在生产/sandbox 使用过，请轮换：

- Discord Webhook（旧 ID：`1334027900847919138`）
- Paddle sandbox 凭证
- 任何曾写入 `.env.local` 并误提交的 Key

### 公开仓库前：清理 Git 历史

若计划将**当前仓库**公开（而非新建仓库），必须先清理历史：

```bash
# 安装 git-filter-repo 后执行（示例）
git filter-repo --path apps/web-app/pdfmask-0c25ba181afd.json --invert-paths --force
```

然后 force push，并再次确认 GitHub Secret Scanning 无告警。

**更推荐**：新建公开仓库，只推送清理后的快照，避免历史残留。

## 目录与许可边界

| 目录 | 许可 | 公开建议 |
|------|------|----------|
| `apps/web-app` | AGPL-3.0 | ✅ 公开 |
| `packages/shared-types` | AGPL（随主项目） | ✅ 公开 |
| `apps/web-app-commercial` | Proprietary | ❌ 保持私有 |
| `packages/commercial-types` | Proprietary | ❌ 保持私有 |

## 阶段 2：定制化内容清理（已完成）

- 站点品牌环境变量化（`NEXT_PUBLIC_SITE_NAME`、`NEXT_PUBLIC_PDF_CREATOR_TAG` 等）
- 移除 About 团队/私人邮箱；用户协议改为通用模板
- 首页移除虚假数据看板、客户 Logo、用户评价；Banner（ProductHunt）已禁用
- Footer 移除 Titanium 版权与硬编码 ICP（改为 `NEXT_PUBLIC_ICP_FILING_NUMBER` 可选）
- PostHog / Discord 改为可选；`env.ts` 不再强制 SaaS 变量
- 无商业模块时隐藏定价入口；Checkout 显示不可用说明
- 部署文档域名占位符化；Supabase 本地 project_id 改为 `pdfmask-dev`

## 阶段 3：开源文档整理（已完成）

- 根目录 [README.md](../../README.md)
- [SECURITY.md](../../SECURITY.md)
- [CONTRIBUTING.md](../../CONTRIBUTING.md)
- 根目录 [LICENSE](../../LICENSE)（AGPL-3.0）
- [02-quick-start.md](./02-quick-start.md) 最小部署指南
- 更新 [docs/README.md](../README.md)、[docs/INDEX.md](../INDEX.md)

## 阶段 4：公开仓库（已完成）

- 公开仓库：[https://github.com/Sawyer-G/PDFMask-core](https://github.com/Sawyer-G/PDFMask-core)
- 发布方式：orphan 分支 `open-source-public` → 远程 `main`（无历史泄露）
- 首个 Release Tag：`v1.0.0`
- 维护脚本（私有仓库）：`scripts/publish-open-source-branch.sh`、`scripts/create-github-public-repo.sh`

### 公开快照排除项

- `apps/web-app-commercial`、`packages/commercial-types`
- `docs/subscription/`、`docs/archive/`
- `.cursor/`、`supabase/.temp/`、`supabase/.branches/`
- 内部发布脚本（仅保留在私有仓库）
