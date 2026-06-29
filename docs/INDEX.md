# PDFredact 文档索引

> 快速导航：查找项目相关文档

## 📚 文档分类

### 🚀 快速开始

1. **[../README.md](../README.md)** - 项目入口（GitHub 首页）
2. **[open-source/02-quick-start.md](./open-source/02-quick-start.md)** - 最小可运行 / 自托管指南
3. **[README.md](./README.md)** - 文档中心概览

### 📦 开源整理

- **[open-source/README.md](./open-source/README.md)** - 开源文档索引
- **[open-source/01-phase1-private-repo-cleanup.md](./open-source/01-phase1-private-repo-cleanup.md)** - 安全与边界清理记录
- **[../SECURITY.md](../SECURITY.md)** - 安全漏洞报告
- **[../CONTRIBUTING.md](../CONTRIBUTING.md)** - 贡献指南

### 🚀 开发与部署（原「快速开始」）
   - 项目介绍
   - 安装与开发
   - 环境变量配置
   - 常见问题

### 🏗️ 架构设计

2. **[architecture-diagram.md](./architecture-diagram.md)** - 系统架构设计
   - 整体架构概览
   - 数据流架构
   - 多区域部署架构
   - 技术栈详情

### 📡 API 文档

3. **[api-doc.md](./api-doc.md)** - API 接口文档
   - Swagger/OpenAPI 规范
   - API 端点说明
   - 使用示例

### 💳 订阅与计费

8. **[subscription-plan.md](./subscription/subscription-plan.md)** - 订阅方案设计
   - 订阅层级设计（Free/Plus/Pro/Business/Enterprise）
   - 功能对比表
   - 积分制系统设计
   - 支付接口设计（Paddle/zpay/Stripe）
   - 成本分析与定价策略

9. **[subscription-implementation-assessment.md](./subscription/subscription-implementation-assessment.md)** - 订阅方案实现评估
   - 功能实现范围评估
   - 代码结构分离方案
   - 开源合规性评估
   - 技术风险评估

10. **[commercial-separation-plan.md](./subscription/commercial-separation-plan.md)** - 商业功能代码分离方案
    - 代码结构调整清单
    - 依赖注入系统设计
    - 实施步骤和检查清单

### 🚢 部署文档

#### 主要文档

4. **[01-deployment-guide.md](./deployment/01-deployment-guide.md)** - 完整部署指南
   - 服务器环境准备
   - 项目部署流程
   - PM2 配置
   - Nginx 配置
   - SSL 证书配置

5. **[02-environment-config.md](./deployment/02-environment-config.md)** - 环境变量配置
   - China 环境配置
   - Global 环境配置
   - 通用配置
   - 配置验证

6. **[03-security.md](./deployment/03-security.md)** - 安全漏洞修复与维护
   - 当前安全状态
   - 已修复漏洞
   - 剩余漏洞详情
   - 安全更新流程

7. **[04-deployment-checklist.md](./deployment/04-deployment-checklist.md)** - 快速检查清单
   - 部署前准备
   - 配置检查项
   - 功能验证

## 📖 阅读路径

### 新开发者
```
../README.md → open-source/02-quick-start.md → architecture-diagram.md
```

### 自托管 / 开源部署
```
open-source/02-quick-start.md → deployment/02-environment-config.md → deployment/04-deployment-checklist.md
```

### 运维人员
```
01-deployment-guide.md → 02-environment-config.md → 04-deployment-checklist.md
```

### 安全维护
```
03-security.md → 01-deployment-guide.md
```

## 📁 文档结构

```
docs/
├── README.md                          # 项目入口
├── architecture-diagram.md            # 架构设计
├── api-doc.md                         # API 文档
├── INDEX.md                           # 文档索引（本文件）
│
├── open-source/                       # 开源整理
│   ├── README.md
│   ├── 01-phase1-private-repo-cleanup.md
│   └── 02-quick-start.md
│
├── subscription/                       # 订阅与计费（内部，不建议公开）
│   ├── subscription-plan.md           # 订阅方案设计
│   ├── subscription-implementation-assessment.md  # 实现评估
│   └── commercial-separation-plan.md  # 代码分离方案
│
├── deployment/
│   ├── 01-deployment-guide.md        # 完整部署指南
│   ├── 02-environment-config.md      # 环境变量配置
│   ├── 03-security.md                 # 安全文档
│   └── 04-deployment-checklist.md    # 快速检查清单
│
└── archive/                            # 归档文档
    ├── CHANGES_SUMMARY.md
    ├── full_strategy_build.md
    └── docker-vs-pm2.md
```

## 🔍 文档查找

### 按主题查找

- **项目入口** → 根目录 `README.md`
- **最小部署** → `open-source/02-quick-start.md`
- **开源整理** → `open-source/` 目录
- **系统架构** → `architecture-diagram.md`
- **API 使用** → `api-doc.md`
- **订阅方案** → `subscription/subscription-plan.md`
- **订阅实现** → `subscription/subscription-implementation-assessment.md`
- **代码分离** → `subscription/commercial-separation-plan.md`
- **部署流程** → `deployment/01-deployment-guide.md`
- **环境配置** → `deployment/02-environment-config.md`
- **安全检查** → `deployment/03-security.md`
- **快速检查** → `deployment/04-deployment-checklist.md`

### 按角色查找

- **开发者** → `README.md`, `architecture-diagram.md`
- **API 开发者** → `api-doc.md`
- **产品/业务** → `subscription/` 目录下所有文档
- **运维人员** → `deployment/` 目录下所有文档
- **安全人员** → `deployment/03-security.md`

## 📝 文档更新记录

- **2025-01-28**: 订阅文档整理
  - 创建 `subscription/` 目录
  - 整理订阅相关文档
  - 更新文档索引和交叉引用
  - 添加订阅文档 README

- **2024-12-06**: 文档整理和重构
  - 整合冗余文档
  - 统一命名规范
  - 添加序号标注
  - 归档历史文档

---

**最后更新：** 2025-01-28

