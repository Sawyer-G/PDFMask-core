# 部署检查清单

> **快速参考**：本文档提供部署检查清单，详细步骤请参考 [`01-deployment-guide.md`](./01-deployment-guide.md)

## 部署前准备

- [ ] 服务器已安装 Node.js 18+
- [ ] 服务器已安装 PM2
- [ ] 服务器已安装 Nginx
- [ ] 域名已解析到服务器 IP
- [ ] 服务器防火墙已开放 80、443 端口

## 环境变量配置

- [ ] `DEPLOYMENT_REGION` 已设置（`china` 或 `global`）
- [ ] `NEXT_PUBLIC_SITE_BASE_URL` 已设置
- [ ] `NODE_ENV=production` 已设置
- [ ] Supabase 配置已填写
- [ ] 区域相关服务配置已填写
  - [ ] China 环境：阿里云 OCR、阿里云 OSS、文心一言
  - [ ] Global 环境：Google Cloud、OpenAI、Stripe
- [ ] 区域切换 URL 已配置（如需要切换功能）

**详细配置参考：** [`02-environment-config.md`](./02-environment-config.md)

## 项目部署

- [ ] 项目代码已上传到服务器
- [ ] 依赖已安装：`pnpm install`
- [ ] 项目已构建：`pnpm build`
- [ ] `.env.production` 文件已创建并配置

## PM2 配置

- [ ] `ecosystem.config.js` 已创建
- [ ] PM2 应用已启动：`pm2 start ecosystem.config.js`
- [ ] PM2 配置已保存：`pm2 save`
- [ ] PM2 开机自启已配置：`pm2 startup`
- [ ] 应用运行正常：`pm2 status`

## Nginx 配置

- [ ] Nginx 配置文件已创建
- [ ] 配置文件已启用
- [ ] Nginx 配置测试通过：`nginx -t`
- [ ] Nginx 已重启：`systemctl restart nginx`
- [ ] Nginx 开机自启已配置：`systemctl enable nginx`

## SSL 证书

- [ ] SSL 证书已获取
- [ ] SSL 证书自动续期已配置
- [ ] HTTPS 访问正常

## 功能验证

- [ ] 网站首页可以正常访问
- [ ] 用户注册/登录功能正常
- [ ] PDF 上传功能正常
- [ ] OCR 识别功能正常
- [ ] 文件存储功能正常
- [ ] 下载功能正常
- [ ] 历史记录功能正常
- [ ] 区域切换功能正常（如配置）

## 性能与监控

- [ ] 页面加载速度正常
- [ ] 服务器资源使用正常（CPU、内存）
- [ ] PM2 监控正常：`pm2 monit`
- [ ] 日志目录已创建并配置

## 安全配置

- [ ] 防火墙已配置
- [ ] SSH 密钥认证已配置（推荐）
- [ ] 定期备份已配置（推荐）
- [ ] 安全漏洞已检查：`pnpm audit`

**安全文档参考：** [`03-security.md`](./03-security.md)

## 部署后检查

- [ ] 主域名访问正常
- [ ] HTTPS 访问正常
- [ ] 浏览器控制台无错误
- [ ] 移动端访问正常（可选）
- [ ] 区域切换功能正常（如配置）

---

**详细部署步骤：** 请参考 [`01-deployment-guide.md`](./01-deployment-guide.md)

