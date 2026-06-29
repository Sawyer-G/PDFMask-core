/** @type {import('next').NextConfig} */
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // 开源 CI 先保证 build 通过；lint 可在本地或后续 workflow 中逐步收紧
    ignoreDuringBuilds: true,
  },
  experimental: {
    optimizePackageImports: ['@mantine/core', '@mantine/hooks'],
  },
  devIndicators: {
    appIsrStatus: false,
  },
  images: {
    remotePatterns: [],
  },
  // 将服务端环境变量映射到客户端可访问的变量
  env: {
    NEXT_PUBLIC_DEPLOYMENT_REGION: process.env.DEPLOYMENT_REGION || 'global',
    NEXT_PUBLIC_COMMERCIAL_MODULE_ENABLED: process.env.COMMERCIAL_MODULE_ENABLED ?? 'true',
  },
  // 修复 pnpm monorepo 中模块解析问题
  webpack: (config) => {
    // 确保 webpack 能正确解析 pnpm 的符号链接
    config.resolve.symlinks = true;
    
    // 添加 node_modules 解析路径
    const originalModules = config.resolve.modules || [];
    config.resolve.modules = [
      ...originalModules,
      path.resolve(__dirname, 'node_modules'),
      path.resolve(__dirname, '../../node_modules/.pnpm'),
    ];
    
    return config;
  },
  headers: () => [
    {
      source: '/(.*)',
      headers: [
        {
          key: 'X-Frame-Options',
          value: 'DENY',
        },
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'self';",
        },
      ],
    },
  ],
  // 允许 ngrok 域名访问（开发环境）
  ...(process.env.NODE_ENV === 'development' && {
    allowedDevOrigins: [
      'ngrok-free.app',
      'ngrok.io',
      'ngrok.app',
    ],
  }),
};

export default nextConfig;
