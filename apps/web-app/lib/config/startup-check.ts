import { envConfig } from '@/lib/config/region';
import { ensureCommercialModuleBootstrapped } from '@/lib/commercial/bootstrap';

/**
 * 应用启动时的配置检查
 */
export const checkStartupConfiguration = () => {
  console.log('🚀 启动配置检查...');

  // 记录当前配置
  envConfig.logConfiguration();

  // 验证环境变量
  const isValid = envConfig.validateEnvironment();

  // 尝试加载商业模块（可选）
  ensureCommercialModuleBootstrapped();

  if (isValid) {
    console.log('✅ 环境变量配置验证通过');
  } else {
    console.error('❌ 环境变量配置验证失败');
    console.error('请检查必需的环境变量是否正确配置');
  }

  return isValid;
};

/**
 * 在应用启动时自动检查配置
 */
if (typeof window === 'undefined') {
  // 只在服务端执行
  checkStartupConfiguration();
}
