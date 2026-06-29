# PDFMask

AI 驱动的 PDF / 图片脱敏工具。支持 OCR 识别、LLM 敏感字段检测、手动框选、规则脱敏与导出。

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE)
[![English README](https://img.shields.io/badge/README-English-blue.svg)](README.en.md)

> 本仓库为 **AGPL-3.0 开源核心**（`web-app` + `shared-types`）。订阅/支付等 SaaS 能力为可选闭源插件，默认不启用。

## 功能概览

- **智能脱敏**：OCR + 大语言模型识别姓名、证件号、邮箱、地址等敏感信息
- **手动编辑**：框选、预览、撤销，支持多页 PDF
- **规则引擎**：自定义正则与关键词规则
- **历史记录**：基于 Supabase 的处理历史与报告（需配置数据库）
- **多区域部署**：Global（Google Cloud + OpenAI）/ China（阿里云 OCR + OSS）

## 仓库结构

```
PDFMask-core/
├── apps/web-app/           # Next.js 主应用（AGPL-3.0）
├── packages/shared-types/  # 共享 TypeScript 类型
├── docs/                   # 架构、部署、API 文档
└── pnpm-workspace.yaml
```

## 快速开始

### 环境要求

- Node.js >= 18
- pnpm >= 8
- Supabase 项目（云端或 [Supabase CLI](https://supabase.com/docs/guides/cli) 本地实例）

### 1. 克隆与安装

```bash
git clone https://github.com/Sawyer-G/PDFMask-core.git
cd PDFMask-core
pnpm install
```

### 2. 配置环境变量

```bash
cp apps/web-app/.env.example apps/web-app/.env.local
```

编辑 `apps/web-app/.env.local`。**最小可运行配置**见 [docs/open-source/02-quick-start.md](docs/open-source/02-quick-start.md)。

### 3. 初始化数据库

在 Supabase SQL Editor 中按顺序执行：

```
apps/web-app/supabase/migrations/
├── 20250127072443_initial_tables.sql
├── 20250128135820_documents_table.sql
├── 20251118110000_history_tables.sql
└── 20250129000000_orders_and_credits_tables.sql   # 可选，积分相关表
```

或使用 Supabase CLI：`supabase db push`（在 `apps/web-app` 目录下）。

### 4. 启动开发服务器

```bash
pnpm dev:web
```

访问 [http://localhost:3000](http://localhost:3000)，进入 **工作区** 上传 PDF 或图片。

### 纯开源模式（默认）

在 `.env.local` 中设置：

```env
COMMERCIAL_MODULE_ENABLED=false
```

此时隐藏定价/支付入口，核心脱敏功能仍可使用。

## 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev:web` | 启动 Web 应用 |
| `pnpm build` | 构建全部应用 |
| `pnpm lint:all` | 代码检查 |
| `pnpm type-check` | TypeScript 类型检查 |

## 部署

- **快速自托管**：[docs/open-source/02-quick-start.md](docs/open-source/02-quick-start.md)
- **生产部署（PM2 + Nginx）**：[docs/deployment/01-deployment-guide.md](docs/deployment/01-deployment-guide.md)
- **环境变量说明**：[docs/deployment/02-environment-config.md](docs/deployment/02-environment-config.md)
- **部署检查清单**：[docs/deployment/04-deployment-checklist.md](docs/deployment/04-deployment-checklist.md)

## 文档索引

| 文档 | 说明 |
|------|------|
| [docs/INDEX.md](docs/INDEX.md) | 完整文档导航 |
| [docs/architecture-diagram.md](docs/architecture-diagram.md) | 系统架构 |
| [docs/api-doc.md](docs/api-doc.md) | API 说明 |
| [docs/open-source/](docs/open-source/) | 开源整理与发布说明 |

## 许可

本项目采用 [AGPL-3.0-or-later](LICENSE)。

根据 AGPL-3.0，若你将修改后的版本作为网络服务对外提供，需向用户提供对应源代码。

## 安全

发现漏洞请阅读 [SECURITY.md](SECURITY.md)。请勿在公开 Issue 中提交密钥或 exploit 细节。

## 参与贡献

欢迎提交 Issue 与 Pull Request。请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)。
