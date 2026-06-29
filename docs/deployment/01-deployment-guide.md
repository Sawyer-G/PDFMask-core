# PDFredact 服务器部署指南

## 一、服务器环境准备

### 1.1 系统要求
- Ubuntu 20.04+ / CentOS 7+ / Debian 10+
- Node.js 18+ 
- PM2（进程管理）
- Nginx（反向代理）
- 域名：your-domain.example.com
- SSL 证书（Let's Encrypt）

### 1.2 安装必要软件

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js 18+ (如果未安装)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装 PM2
sudo npm install -g pm2

# 安装 Nginx
sudo apt install nginx -y

# 安装 Certbot (用于 SSL 证书)
sudo apt install certbot python3-certbot-nginx -y
```

## 二、项目部署

### 2.1 克隆项目到服务器

```bash
# 创建项目目录
sudo mkdir -p /var/www/pdfmask
sudo chown $USER:$USER /var/www/pdfmask

# 克隆项目（或上传项目文件）
cd /var/www/pdfmask
git clone <your-repo-url> .

# 安装依赖
pnpm install
```

### 2.2 配置环境变量

创建 `.env.production` 文件：

```bash
cd /var/www/pdfmask/apps/web-app
nano .env.production
```

**环境变量配置说明：**

详细的环境变量配置请参考 `docs/deployment/02-environment-config.md`。

**快速配置（China 环境必需变量）：**

```env
# 部署区域配置
DEPLOYMENT_REGION=china
REGION_NAME=China
REGION_TIMEZONE=Asia/Shanghai

# 站点配置
NEXT_PUBLIC_SITE_BASE_URL=https://your-domain.example.com
NODE_ENV=production

# 区域切换 URL 配置（用于前端切换功能）
NEXT_PUBLIC_CHINA_REGION_URL=https://your-domain.example.com
NEXT_PUBLIC_GLOBAL_REGION_URL=https://your-global-domain.example.com

# Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# 阿里云 OCR 配置（China 环境必需）
ALIYUN_OCR_ACCESS_KEY_ID=your-access-key-id
ALIYUN_OCR_ACCESS_KEY_SECRET=your-access-key-secret
ALIYUN_OCR_ENDPOINT=ocr.cn-shanghai.aliyuncs.com
ALIYUN_OCR_REGION=cn-shanghai

# 阿里云 OSS 配置（China 环境必需）
ALIYUN_OSS_ACCESS_KEY_ID=your-access-key-id
ALIYUN_OSS_ACCESS_KEY_SECRET=your-access-key-secret
ALIYUN_OSS_REGION=cn-shanghai
ALIYUN_OSS_BUCKET_NAME=your-bucket-name
ALIYUN_OSS_ENDPOINT=oss-cn-shanghai.aliyuncs.com

# 文心一言配置（China 环境 AI 服务）
BAIDU_WENXIN_API_KEY=your-api-key
BAIDU_WENXIN_SECRET_KEY=your-secret-key

# 其他可选配置
AI_PROMPT=你的 AI 提示词
USE_MOCK_LLM=false
```

**Global 环境配置：**

如需部署 Global 区域，将 `DEPLOYMENT_REGION=global`，并配置 Google Cloud 和 OpenAI 相关变量。详细说明见 `docs/deployment/02-environment-config.md`。

### 2.3 构建项目

```bash
cd /var/www/pdfmask
pnpm build
```

## 三、PM2 配置

### 3.1 创建 PM2 配置文件

创建 `ecosystem.config.js` 文件：

```bash
cd /var/www/pdfmask
nano ecosystem.config.js
```

**配置文件内容：**

```javascript
module.exports = {
  apps: [
    {
      name: 'pdfmask-web',
      script: 'pnpm',
      args: 'start --filter=web-app',
      cwd: '/var/www/pdfmask',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: '/var/log/pm2/pdfmask-error.log',
      out_file: '/var/log/pm2/pdfmask-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '1G',
      watch: false,
    },
  ],
};
```

### 3.2 启动 PM2

```bash
# 创建日志目录
sudo mkdir -p /var/log/pm2
sudo chown $USER:$USER /var/log/pm2

# 启动应用
pm2 start ecosystem.config.js

# 保存 PM2 配置
pm2 save

# 设置开机自启
pm2 startup
# 执行上面命令输出的 sudo 命令
```

### 3.3 PM2 常用命令

```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs pdfmask-web

# 重启应用
pm2 restart pdfmask-web

# 停止应用
pm2 stop pdfmask-web

# 删除应用
pm2 delete pdfmask-web
```

## 四、Nginx 配置

### 4.1 创建 Nginx 配置文件

```bash
sudo nano /etc/nginx/sites-available/your-domain.example.com
```

**配置文件内容：**

```nginx
# HTTP 重定向到 HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name your-domain.example.com www.your-domain.example.com;

    # Let's Encrypt 验证
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    # 重定向到 HTTPS
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS 配置
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name your-domain.example.com www.your-domain.example.com;

    # SSL 证书配置（Certbot 会自动配置）
    ssl_certificate /etc/letsencrypt/live/your-domain.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # 安全头
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # 日志
    access_log /var/log/nginx/pdfmask-access.log;
    error_log /var/log/nginx/pdfmask-error.log;

    # 客户端最大上传大小（根据需求调整）
    client_max_body_size 50M;

    # 代理到 Next.js 应用
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # WebSocket 支持（如果需要）
    location /_next/webpack-hmr {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### 4.2 启用 Nginx 配置

```bash
# 创建符号链接
sudo ln -s /etc/nginx/sites-available/your-domain.example.com /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx

# 设置开机自启
sudo systemctl enable nginx
```

## 五、SSL 证书配置

### 5.1 获取 Let's Encrypt 证书

```bash
# 确保域名已解析到服务器 IP
# 执行 Certbot 获取证书
sudo certbot --nginx -d your-domain.example.com -d www.your-domain.example.com

# 按照提示输入邮箱等信息
# Certbot 会自动配置 Nginx
```

### 5.2 自动续期配置

Let's Encrypt 证书有效期为 90 天，需要配置自动续期。Certbot 在获取证书时会尝试自动配置，但需要验证是否成功。

#### 5.2.1 验证自动续期配置

```bash
# 检查 Certbot timer 状态
sudo systemctl status certbot.timer

# 查看系统定时任务
sudo systemctl list-timers | grep certbot

# 测试续期（不会真正续期）
sudo certbot renew --dry-run
```

#### 5.2.2 如果自动续期未配置

如果 `systemctl status certbot.timer` 显示 "not found" 或 "inactive"，需要手动配置：

**方法 1：启用 Certbot Timer（推荐）**

```bash
# 启用 timer
sudo systemctl enable certbot.timer

# 启动 timer
sudo systemctl start certbot.timer

# 验证状态
sudo systemctl status certbot.timer

# 查看下次运行时间
sudo systemctl list-timers certbot.timer
```

**方法 2：使用 Crontab（备选方案）**

如果 systemd timer 不可用，可以使用 crontab：

```bash
# 编辑 root 用户的 crontab
sudo crontab -e

# 添加以下行（每天凌晨 2 点检查并续期）
0 2 * * * /usr/bin/certbot renew --quiet --deploy-hook "systemctl reload nginx"
```

#### 5.2.3 配置续期后自动重载 Nginx

由于使用了 standalone 模式获取证书，需要配置续期后自动重载 Nginx：

```bash
# 创建续期后执行脚本
sudo mkdir -p /etc/letsencrypt/renewal-hooks/deploy
sudo nano /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
```

**脚本内容：**

```bash
#!/bin/bash
# Certbot 续期后自动重载 Nginx

# 重载 Nginx（不中断服务）
systemctl reload nginx

# 记录日志
echo "$(date): SSL certificate renewed, Nginx reloaded" >> /var/log/letsencrypt/renewal.log
```

```bash
# 设置执行权限
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh

# 测试续期脚本
sudo certbot renew --dry-run
```

#### 5.2.4 验证自动续期

```bash
# 1. 检查 timer 状态
sudo systemctl status certbot.timer

# 2. 测试续期（dry-run）
sudo certbot renew --dry-run

# 3. 查看证书到期时间
sudo certbot certificates

# 4. 查看续期日志
sudo tail -f /var/log/letsencrypt/letsencrypt.log
```

**预期结果：**
- Timer 状态：`active (waiting)`
- 测试续期：`The dry run was successful`
- 证书信息：显示到期日期和续期配置

#### 5.2.5 监控证书到期（可选）

创建监控脚本，定期检查证书状态：

```bash
# 创建监控脚本
sudo nano /usr/local/bin/check-ssl-cert.sh
```

**脚本内容：**

```bash
#!/bin/bash
# SSL 证书监控脚本

DOMAIN="your-domain.example.com"
CERT_PATH="/etc/letsencrypt/live/${DOMAIN}/cert.pem"
LOG_FILE="/var/log/ssl-cert-check.log"

if [ -f "$CERT_PATH" ]; then
    EXPIRY_DATE=$(openssl x509 -in "$CERT_PATH" -noout -enddate | cut -d= -f2)
    EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s)
    CURRENT_EPOCH=$(date +%s)
    DAYS_UNTIL_EXPIRY=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))
    
    echo "$(date): Certificate expires in $DAYS_UNTIL_EXPIRY days" >> "$LOG_FILE"
    
    if [ $DAYS_UNTIL_EXPIRY -lt 30 ]; then
        echo "$(date): WARNING: Certificate expires in less than 30 days!" >> "$LOG_FILE"
    fi
else
    echo "$(date): ERROR: Certificate file not found!" >> "$LOG_FILE"
fi
```

```bash
# 设置执行权限
sudo chmod +x /usr/local/bin/check-ssl-cert.sh

# 添加到 crontab（每周检查一次）
sudo crontab -e
# 添加：0 3 * * 0 /usr/local/bin/check-ssl-cert.sh
```

## 六、域名解析配置

在域名服务商（如阿里云、腾讯云）配置 DNS 解析：

```
类型    主机记录    记录值           TTL
A       @         服务器公网IP      600
A       www       服务器公网IP      600
```

## 七、防火墙配置

```bash
# 如果使用 UFW
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable

# 如果使用 firewalld
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## 八、验证部署

### 8.1 检查服务状态

```bash
# 检查 PM2
pm2 status

# 检查 Nginx
sudo systemctl status nginx

# 检查端口
sudo netstat -tlnp | grep :3000
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443
```

### 8.2 测试访问

1. 访问 `https://your-domain.example.com` 检查是否正常
2. 检查浏览器控制台是否有错误
3. 测试主要功能是否正常

## 九、监控和维护

### 9.1 日志查看

```bash
# PM2 日志
pm2 logs pdfmask-web --lines 100

# Nginx 访问日志
sudo tail -f /var/log/nginx/pdfmask-access.log

# Nginx 错误日志
sudo tail -f /var/log/nginx/pdfmask-error.log

# Next.js 日志（在 PM2 日志中）
pm2 logs pdfmask-web | grep -i error
```

### 9.2 性能监控

```bash
# PM2 监控
pm2 monit

# 系统资源
htop
```

### 9.3 更新部署

```bash
cd /var/www/pdfmask

# 拉取最新代码
git pull

# 安装依赖（如果有新依赖）
pnpm install

# 重新构建
pnpm build

# 重启应用
pm2 restart pdfmask-web
```

## 十、常见问题

### 10.1 502 Bad Gateway

- 检查 PM2 是否运行：`pm2 status`
- 检查应用是否监听 3000 端口：`sudo netstat -tlnp | grep :3000`
- 检查 Nginx 错误日志：`sudo tail -f /var/log/nginx/pdfmask-error.log`

### 10.2 SSL 证书问题

- **检查证书是否过期**：`sudo certbot certificates`
- **手动续期**：`sudo certbot renew`
- **检查自动续期配置**：`sudo systemctl status certbot.timer`
- **测试自动续期**：`sudo certbot renew --dry-run`
- **如果 timer 未运行**：
  ```bash
  sudo systemctl enable certbot.timer
  sudo systemctl start certbot.timer
  ```
- **查看证书到期时间**：
  ```bash
  openssl x509 -in /etc/letsencrypt/live/your-domain.example.com/cert.pem -noout -dates
  ```
- **配置续期后重载 Nginx**：参考 `docs/deployment/ssl-auto-renewal.md` 详细说明

### 10.3 内存不足

- 检查内存使用：`free -h`
- 调整 PM2 内存限制：修改 `ecosystem.config.js` 中的 `max_memory_restart`

### 10.4 环境变量未生效

- 确保 `.env.production` 文件存在且格式正确
- 重启 PM2：`pm2 restart pdfmask-web`
- 检查环境变量：`pm2 env pdfmask-web`

## 十一、安全更新

### 11.1 及时更新依赖

项目依赖需要定期更新以修复安全漏洞：

```bash
# 检查已知漏洞
pnpm audit

# 更新 Next.js 到安全版本（示例）
cd apps/web-app
pnpm add next@15.0.5

# 重新构建和部署
cd ../..
pnpm build
pm2 restart pdfmask-web
```

**详细的安全更新流程请参考：** [`03-security.md`](./03-security.md)

### 11.2 安全更新检查清单

- [ ] 检查 `pnpm audit` 输出
- [ ] 查看云服务商安全告警
- [ ] 阅读 Next.js 官方安全公告
- [ ] 更新到安全版本
- [ ] 测试构建和运行
- [ ] 部署到生产环境

## 十二、安全建议

1. **定期更新系统**：`sudo apt update && sudo apt upgrade`
2. **配置 fail2ban**：防止暴力破解
3. **使用强密码**：SSH 和数据库密码
4. **定期备份**：数据库和重要文件
5. **监控日志**：及时发现异常访问
6. **限制 SSH 访问**：使用密钥认证，禁用密码登录

## 十二、备份策略

```bash
# 创建备份脚本
nano /var/www/pdfmask/backup.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/pdfmask"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# 备份环境变量
cp /var/www/pdfmask/apps/web-app/.env.production $BACKUP_DIR/env_$DATE

# 备份 PM2 配置
pm2 save
cp ~/.pm2/dump.pm2 $BACKUP_DIR/pm2_$DATE

echo "Backup completed: $DATE"
```

```bash
# 设置执行权限
chmod +x /var/www/pdfmask/backup.sh

# 添加到 crontab（每天凌晨 2 点备份）
crontab -e
# 添加：0 2 * * * /var/www/pdfmask/backup.sh
```

---

**部署完成后，访问 https://your-domain.example.com 即可使用服务。**

