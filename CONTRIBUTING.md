# 贡献指南

感谢你对 PDFMask 的关注！本文档说明如何参与贡献。

## 开始之前

1. 阅读 [README.md](README.md) 与 [docs/open-source/02-quick-start.md](docs/open-source/02-quick-start.md) 完成本地环境搭建
2. 了解许可：本项目为 **AGPL-3.0-or-later**，你的贡献将按相同许可发布

## 开发流程

```bash
git clone https://github.com/Sawyer-G/PDFMask-core.git
cd PDFMask-core
pnpm install
cp apps/web-app/.env.example apps/web-app/.env.local
pnpm dev:web
```

## 分支与提交

- 功能：`feature/{开发者名}-{功能描述}`
- 修复：`bugfix/{开发者名}-{问题描述}`

提交信息采用 Conventional Commits，**使用中文描述**：

```
feat(web-app): 添加批量导出功能
fix(api): 修复历史记录分页错误
docs: 更新快速开始文档
```

## Pull Request 检查清单

- [ ] 变更范围聚焦，不包含无关重构
- [ ] 未提交 `.env`、密钥文件或构建产物
- [ ] 本地 `pnpm build` 或至少 `pnpm dev:web` 可正常运行
- [ ] 新增环境变量已更新 `apps/web-app/.env.example` 与相关文档
- [ ] 涉及 UI 变更时附简要说明或截图

## 代码规范

- TypeScript / React 遵循仓库现有风格
- 共享类型放在 `packages/shared-types`，保持**无运行时依赖**
- 与 SaaS/支付相关的扩展应通过 `lib/commercial/interfaces.ts` 抽象，避免在核心中硬编码商业细节

## 问题反馈

- **Bug / 功能请求**：使用 GitHub Issue，提供复现步骤与环境信息
- **安全问题**：请勿公开 Issue，见 [SECURITY.md](SECURITY.md)

## 文档贡献

文档位于 `docs/`。修改部署或环境变量说明时，请同步更新：

- `apps/web-app/.env.example`
- `docs/open-source/02-quick-start.md`（若影响最小部署路径）

## 维护者：同步公开仓库

公开仓库 [PDFMask-core](https://github.com/Sawyer-G/PDFMask-core) 由私有 monorepo 的快照发布，**不包含 Git 历史**。

在私有仓库中整理并提交后：

```bash
# 1. 生成 orphan 分支（在私有仓库根目录）
bash scripts/publish-open-source-branch.sh

# 2. 切回开发分支并推送到 GitHub 公开仓
git checkout feature/subscription   # 或你的开发分支
bash scripts/create-github-public-repo.sh PDFMask-core
```

脚本会推送 `open-source-public` → 公开仓 `main`，并更新 tag / Release / topics（如已配置）。
