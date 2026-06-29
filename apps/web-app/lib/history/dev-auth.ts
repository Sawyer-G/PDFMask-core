// 开发环境认证绕过工具
// 生产环境强制禁用，即使误设 BYPASS_AUTH=true 也不会生效

export const DEV_BYPASS_AUTH =
  process.env.NODE_ENV !== 'production' && process.env.BYPASS_AUTH === 'true';

// 模拟用户ID，用于开发测试
export const DEV_USER_ID = process.env.DEV_USER_ID || '00000000-0000-0000-0000-000000000001';

export function getDevUser() {
  if (!DEV_BYPASS_AUTH) {
    return null;
  }

  return {
    id: DEV_USER_ID,
    email: 'dev@test.com',
    role: 'authenticated',
  };
}
