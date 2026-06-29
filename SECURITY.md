# 安全策略

## 支持的版本

我们仅为当前主分支及最近发布的版本提供安全更新。自托管部署者请自行跟踪上游变更并及时升级。

| 版本 | 支持状态 |
|------|----------|
| 主分支 `main` | ✅ 支持 |
| 最新 Release Tag（如 `v1.0.0`） | ✅ 支持 |
| 其他旧版本 | ❌ 不保证 |

## 报告漏洞

**请勿在公开 GitHub Issue 中报告安全漏洞。**

请通过以下方式私下联系维护者（任选其一）：

1. **GitHub Security Advisories（推荐）**  
   在 [PDFMask-core Security](https://github.com/Sawyer-G/PDFMask-core/security/advisories/new) 提交私密漏洞报告。

2. **邮件**  
   发送至你在部署中配置的 `NEXT_PUBLIC_SUPPORT_EMAIL`（自托管默认请在 `.env.local` 中设置你自己的邮箱）。

报告内容请包含：

- 漏洞类型与影响范围
- 复现步骤（PoC 可附于私密渠道）
- 受影响版本 / 提交
- 建议修复思路（如有）

我们将在 **5 个工作日内** 确认收到，并尽力在 **30 天内** 给出修复计划或缓解方案。

## 请勿提交的内容

以下信息**不应**出现在 Issue、PR 或公开讨论中：

- API Key、Webhook Secret、数据库连接串
- Google Cloud / 阿里云服务账号 JSON 或私钥
- Supabase `service_role` 密钥
- 用户隐私数据或未脱敏的样例文件

## 自托管安全建议

1. **密钥管理**：所有密钥通过环境变量或密钥管理服务注入，勿提交到 Git
2. **生产环境**：确保 `BYPASS_AUTH` 未设置；`NODE_ENV=production`
3. **Supabase**：`service_role` 密钥仅用于服务端，不可暴露给客户端
4. **依赖更新**：定期运行 `pnpm audit` 并升级有漏洞的依赖
5. **网络**：生产环境启用 HTTPS；按需配置防火墙与速率限制

## 已知安全相关配置

- 认证绕过开关 `BYPASS_AUTH` 在生产环境（`NODE_ENV=production`）下已被代码强制禁用
- Discord Webhook、PostHog 为可选集成，未配置时不发送数据
- 商业 SaaS 插件为闭源组件，自托管时请仅加载可信来源的代码

## 致谢

感谢负责任地披露安全问题的研究人员与用户。
