# PDFMask 文档中心

> 项目入口请先阅读根目录 [README.md](../README.md)。

基于 Next.js 15 + pnpm + Turbo 的 Monorepo。主应用 `apps/web-app` 提供 PDF/图像脱敏能力，可选商业模块 `apps/web-app-commercial` 提供 SaaS 计费。

## 目录结构（当前仓库）

```
PDFMask/
├── apps/
│   ├── web-app/               # Next.js 主应用（AGPL，开源核心）
│   └── web-app-commercial/    # 商业模块（Proprietary，可选）
├── packages/
│   ├── shared-types/          # 共享类型（无运行时依赖）
│   └── commercial-types/      # 商业类型（Proprietary）
├── docs/
│   ├── open-source/           # 开源整理与快速开始
│   ├── deployment/            # 部署与环境配置
│   └── subscription/          # 订阅/计费内部文档（不建议公开）
└── pnpm-workspace.yaml
```

## 快速开始

```bash
pnpm install
cp apps/web-app/.env.example apps/web-app/.env.local
# 编辑 .env.local 后：
pnpm dev:web
```

详细步骤：[open-source/02-quick-start.md](./open-source/02-quick-start.md)

## 环境变量

复制模板：

```bash
cp apps/web-app/.env.example apps/web-app/.env.local
```

- 完整说明：[deployment/02-environment-config.md](./deployment/02-environment-config.md)
- 纯开源模式：`COMMERCIAL_MODULE_ENABLED=false`

## 常用命令

```bash
pnpm dev:web          # 启动 Web 应用
pnpm build            # 构建
pnpm lint:all         # 代码检查
pnpm type-check       # 类型检查
```

## 文档导航

完整索引见 [INDEX.md](./INDEX.md)。

| 主题 | 文档 |
|------|------|
| 开源 / 自托管 | [open-source/](./open-source/) |
| 架构 | [architecture-diagram.md](./architecture-diagram.md) |
| API | [api-doc.md](./api-doc.md) |
| 部署 | [deployment/01-deployment-guide.md](./deployment/01-deployment-guide.md) |
| 安全 | 根目录 [SECURITY.md](../SECURITY.md) |

## 许可

- 开源核心：AGPL-3.0-or-later（见根目录 [LICENSE](../LICENSE)）
- 商业模块：Proprietary（见 `apps/web-app-commercial/LICENSE`）
