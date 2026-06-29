# 开源整理文档

本目录记录 PDFMask 开源发布的清理、边界划分与自托管指南。

| 文档 | 说明 |
|------|------|
| [01-phase1-private-repo-cleanup.md](./01-phase1-private-repo-cleanup.md) | 安全清理、商业边界、公开仓库发布记录 |
| [02-quick-start.md](./02-quick-start.md) | 最小可运行 / 自托管部署指南 |

## 公开仓库

**https://github.com/Sawyer-G/PDFMask-core**

## 公开仓库包含的文件

```
README.md
README.en.md
LICENSE
SECURITY.md
CONTRIBUTING.md
.github/workflows/ci.yml
pnpm-workspace.yaml
package.json
turbo.json
apps/web-app/
packages/shared-types/
docs/          # 不含 docs/subscription/ 与 docs/archive/
```

## 保持私有的内容

- `apps/web-app-commercial/`
- `packages/commercial-types/`
- `docs/subscription/`（内部商业设计文档）
- `.cursor/`、发布脚本、任何 `.env.local` 与凭据 JSON

## 维护者发布流程

```bash
bash scripts/publish-open-source-branch.sh
git checkout feature/subscription
bash scripts/create-github-public-repo.sh PDFMask-core
```
