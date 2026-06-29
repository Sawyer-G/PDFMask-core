# Supabase 开发环境配置指南

> 本指南说明如何在 Supabase 在线平台上创建开发环境项目，并配置本地开发环境，确保不影响生产环境。

## 📋 概述

Supabase 支持多个项目，每个项目完全独立：
- **生产环境项目**：用于生产环境，数据和服务独立
- **开发环境项目**：用于本地开发和测试，数据和服务独立

通过环境变量切换项目，确保开发和生产环境完全隔离。

---

## 🚀 步骤1：在 Supabase Dashboard 创建开发项目

### 1.1 登录 Supabase Dashboard

1. 访问 [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. 使用您的账户登录

### 1.2 创建新项目

1. 点击右上角的 **"New Project"** 按钮
2. 填写项目信息：
   - **Name**: `pdfredact-dev`（或您喜欢的名称，建议加上 `-dev` 后缀）
   - **Database Password**: 设置一个强密码（**重要：请妥善保存**）
   - **Region**: 选择与生产环境相同的区域（或根据需求选择）
   - **Pricing Plan**: 选择 **Free** 计划（开发环境足够使用）

3. 点击 **"Create new project"**
4. 等待项目创建完成（通常需要 1-2 分钟）

### 1.3 获取项目配置信息

项目创建完成后，在项目 Dashboard 中：

1. 进入 **Settings** → **API**
2. 记录以下信息：
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJhbGc...`（用于客户端）
   - **service_role key**: `eyJhbGc...`（用于服务端，**保密**）

---

## 🔧 步骤2：配置本地开发环境

### 2.1 创建本地环境变量文件

在项目根目录或 `apps/web-app/` 目录下创建 `.env.local` 文件：

```bash
# 在项目根目录
touch apps/web-app/.env.local
```

### 2.2 配置开发环境变量

编辑 `apps/web-app/.env.local`，添加开发环境的 Supabase 配置：

```env
# ==================== Supabase 开发环境配置 ====================
# 开发环境 Supabase 项目配置
NEXT_PUBLIC_SUPABASE_URL=https://your-dev-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-dev-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-dev-service-role-key

# Google OAuth（如果需要）
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=your-dev-google-secret

# ==================== 其他开发环境配置 ====================
# 部署区域（开发环境通常使用 global）
DEPLOYMENT_REGION=global

# 站点 URL（本地开发）
NEXT_PUBLIC_SITE_BASE_URL=http://localhost:3000

# 其他配置...
# （复制生产环境的其他配置，但使用开发环境的密钥）
```

**重要提示**：
- `.env.local` 文件会被 `.gitignore` 忽略，不会提交到代码库
- 生产环境配置保留在部署平台的环境变量中，不会被覆盖

### 2.3 环境变量优先级

Next.js 环境变量加载顺序（优先级从高到低）：
1. `.env.local` - 本地开发环境（**最高优先级**）
2. `.env.development` - 开发环境（如果存在）
3. `.env` - 默认环境变量

这意味着 `.env.local` 中的配置会覆盖其他环境变量文件。

---

## 🗄️ 步骤3：迁移数据库结构到开发项目

### 3.1 方法1：使用 Supabase Dashboard（推荐）

1. **在开发项目中运行迁移**：
   - 进入开发项目的 Dashboard
   - 点击左侧菜单 **SQL Editor**
   - 点击 **New Query**
   - 复制所有迁移文件的内容（按时间顺序）
   - 依次执行每个迁移文件

2. **迁移文件顺序**：
   ```
   apps/web-app/supabase/migrations/
   ├── 20250127072443_initial_tables.sql
   ├── 20250128135820_documents_table.sql
   ├── 20251118110000_history_tables.sql
   └── 20250129000000_orders_and_credits_tables.sql  # 最新创建的
   ```

3. **执行步骤**：
   - 打开第一个迁移文件
   - 复制全部 SQL 内容
   - 粘贴到 SQL Editor
   - 点击 **Run** 执行
   - 重复以上步骤，按顺序执行所有迁移文件

### 3.2 方法2：使用 Supabase CLI（可选）

如果您安装了 Supabase CLI：

```bash
# 1. 链接到开发项目
supabase link --project-ref your-dev-project-ref

# 2. 推送所有迁移
supabase db push
```

**获取 project-ref**：
- 在 Supabase Dashboard 中，项目 URL 格式为：`https://xxxxx.supabase.co`
- `xxxxx` 就是 project-ref

---

## ✅ 步骤4：验证配置

### 4.1 检查环境变量

```bash
# 在项目根目录运行
cd apps/web-app
node -e "console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)"
```

### 4.2 测试数据库连接

1. 启动开发服务器：
   ```bash
   pnpm dev
   ```

2. 访问应用并尝试：
   - 注册新用户
   - 登录
   - 查看是否能正常访问数据库

3. 在 Supabase Dashboard 中检查：
   - **Table Editor** → 查看表是否创建成功
   - **Authentication** → 查看用户是否创建成功

### 4.3 验证数据隔离

**重要检查**：
- ✅ 在开发环境中创建的用户不会出现在生产环境
- ✅ 在开发环境中的数据不会影响生产环境
- ✅ 两个环境完全独立

---

## 🔒 步骤5：确保生产环境安全

### 5.1 环境变量管理

**生产环境**：
- 环境变量配置在部署平台（Vercel、Railway 等）
- 不要在生产环境使用 `.env.local`
- 定期检查生产环境的环境变量是否正确

**开发环境**：
- 使用 `.env.local` 配置本地开发
- 确保 `.env.local` 在 `.gitignore` 中
- 不要将 `.env.local` 提交到代码库

### 5.2 检查 .gitignore

确保 `.gitignore` 包含：

```gitignore
# 环境变量文件
.env.local
.env*.local
```

### 5.3 团队协作

如果多人协作开发：

1. **创建 `.env.example`**：
   ```bash
   # 复制生产环境配置作为模板（不包含敏感信息）
   cp apps/web-app/.env.local apps/web-app/.env.example
   # 编辑 .env.example，将敏感值替换为占位符
   ```

2. **团队成员**：
   - 复制 `.env.example` 为 `.env.local`
   - 填写自己的开发项目配置

---

## 📝 步骤6：数据库迁移管理

### 6.1 开发新功能时

1. **创建迁移文件**：
   ```bash
   # 在 apps/web-app/supabase/migrations/ 目录下
   # 创建新的迁移文件，命名格式：YYYYMMDDHHMMSS_description.sql
   ```

2. **先在开发环境测试**：
   - 在开发项目的 SQL Editor 中执行迁移
   - 测试功能是否正常

3. **应用到生产环境**：
   - 测试通过后，在生产项目的 SQL Editor 中执行相同的迁移
   - 或使用 Supabase CLI 推送迁移

### 6.2 迁移文件命名规范

```
格式：YYYYMMDDHHMMSS_description.sql

示例：
20250129000000_orders_and_credits_tables.sql
20250130000000_add_new_feature.sql
```

---

## 🎯 最佳实践

### 1. 环境隔离

- ✅ **开发环境**：使用独立的 Supabase 项目
- ✅ **生产环境**：使用独立的 Supabase 项目
- ✅ **测试环境**（可选）：可以创建第三个项目用于测试

### 2. 数据管理

- ✅ **开发环境**：可以随意测试，数据可以重置
- ✅ **生产环境**：定期备份，谨慎操作
- ✅ **迁移顺序**：先在开发环境测试，再应用到生产环境

### 3. 密钥管理

- ✅ **开发环境密钥**：可以存储在 `.env.local`（不提交到代码库）
- ✅ **生产环境密钥**：存储在部署平台的环境变量中
- ✅ **不要混用**：确保开发和生产使用不同的密钥

### 4. 成本控制

- ✅ **开发环境**：使用 Free 计划足够
- ✅ **生产环境**：根据实际需求选择计划
- ✅ **定期检查**：监控两个项目的使用量

---

## 🚨 常见问题

### Q1: 如何确认当前使用的是哪个 Supabase 项目？

**A**: 检查环境变量：
```bash
echo $NEXT_PUBLIC_SUPABASE_URL
```
或在代码中打印：
```typescript
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
```

### Q2: 开发环境的数据会影响到生产环境吗？

**A**: **不会**。两个项目完全独立：
- 不同的数据库
- 不同的认证系统
- 不同的存储空间
- 完全隔离

### Q3: 如何同步生产环境的数据到开发环境？

**A**: 不建议直接同步生产数据（涉及隐私和安全）。如果需要测试数据：
1. 在开发环境手动创建测试数据
2. 或使用 Supabase 的数据库备份/恢复功能（谨慎使用）

### Q4: 迁移文件需要同时在两个环境执行吗？

**A**: **是的**。迁移文件需要在两个环境都执行：
1. 先在开发环境测试
2. 测试通过后，再在生产环境执行

### Q5: 如何重置开发环境的数据？

**A**: 在 Supabase Dashboard：
1. 进入开发项目
2. **Settings** → **Database** → **Reset Database**
3. 重新执行所有迁移文件

---

## 📚 相关文档

- [Supabase 多项目管理](https://supabase.com/docs/guides/platform/managing-environments)
- [Supabase 数据库迁移](https://supabase.com/docs/guides/database/migrations)
- [Next.js 环境变量](https://nextjs.org/docs/app/building-your-application/configuring/environment-variables)

---

## ✅ 检查清单

完成配置后，请确认：

- [ ] 在 Supabase Dashboard 创建了开发项目
- [ ] 获取了开发项目的 URL 和密钥
- [ ] 创建了 `.env.local` 文件
- [ ] 配置了开发环境的 Supabase 变量
- [ ] 在开发项目中执行了所有数据库迁移
- [ ] 验证了开发环境可以正常连接数据库
- [ ] 确认了 `.env.local` 在 `.gitignore` 中
- [ ] 测试了开发环境的功能是否正常
- [ ] 确认了开发和生产环境完全隔离

---

**配置完成后，您就可以安全地在开发环境中测试新功能，而不会影响生产环境！** 🎉


