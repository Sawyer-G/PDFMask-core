import { logError, LogDomain } from '@/utils/logger';

const DOMAIN: LogDomain = 'env-config';

export enum DeploymentRegion {
  GLOBAL = 'global',
  CHINA = 'china'
}

export interface RegionConfig {
  region: DeploymentRegion;
  name: string;
  timezone: string;
  services: {
    ocr: string;
    storage: string;
    ai: string;
    payment: string;
    notification: string;
  };
}

/**
 * 环境变量配置管理器
 */
export class EnvConfigManager {
  private static instance: EnvConfigManager;
  private config: RegionConfig | null = null;

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  private constructor() {}

  public static getInstance(): EnvConfigManager {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!EnvConfigManager.instance) {
      EnvConfigManager.instance = new EnvConfigManager();
    }
    return EnvConfigManager.instance;
  }

  /**
   * 获取当前部署区域
   */
  public getDeploymentRegion(): DeploymentRegion {
    const region = process.env.DEPLOYMENT_REGION as DeploymentRegion;
    return region === DeploymentRegion.CHINA ? DeploymentRegion.CHINA : DeploymentRegion.GLOBAL;
  }

  /**
   * 检查是否为指定区域
   */
  public isRegion(region: DeploymentRegion): boolean {
    return this.getDeploymentRegion() === region;
  }

  /**
   * 检查是否为中国区域
   */
  public isChinaRegion(): boolean {
    return this.isRegion(DeploymentRegion.CHINA);
  }

  /**
   * 检查是否为全球区域
   */
  public isGlobalRegion(): boolean {
    return this.isRegion(DeploymentRegion.GLOBAL);
  }

  /**
   * 获取区域配置
   */
  public getRegionConfig(): RegionConfig {
    if (this.config) {
      return this.config;
    }

    const region = this.getDeploymentRegion();

    if (region === DeploymentRegion.CHINA) {
      this.config = {
        region: DeploymentRegion.CHINA,
        name: process.env.REGION_NAME || 'China',
        timezone: process.env.REGION_TIMEZONE || 'Asia/Shanghai',
        services: {
          ocr: 'Aliyun OCR',
          storage: 'Aliyun OSS',
          ai: 'Wenxin',
          payment: 'Alipay/WeChat Pay',
          notification: 'DingTalk',
        },
      };
    } else {
      this.config = {
        region: DeploymentRegion.GLOBAL,
        name: process.env.REGION_NAME || 'Global',
        timezone: process.env.REGION_TIMEZONE || 'UTC',
        services: {
          ocr: 'Google Vision',
          storage: 'Google Storage',
          ai: 'OpenAI',
          payment: 'Stripe',
          notification: 'Discord',
        },
      };
    }

    return this.config;
  }

  /**
   * 验证环境变量配置
   */
  public validateEnvironment(): boolean {
    try {
      const region = this.getDeploymentRegion();

      if (region === DeploymentRegion.CHINA) {
        return this.validateChinaConfig();
      }
        return this.validateGlobalConfig();
    } catch (error) {
      logError({
        domain: DOMAIN,
        message: '环境变量验证失败',
        error: error instanceof Error ? error : new Error('Unknown error'),
      });
      return false;
    }
  }

  /**
   * 验证中国区域配置
   */
  private validateChinaConfig(): boolean {
    const requiredVars = [
      'ALIYUN_OCR_ACCESS_KEY_ID',
      'ALIYUN_OCR_ACCESS_KEY_SECRET',
      'ALIYUN_OSS_ACCESS_KEY_ID',
      'ALIYUN_OSS_ACCESS_KEY_SECRET',
      'ALIYUN_OSS_BUCKET_NAME',
    ];

    const missingVars = requiredVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      logError({
        domain: DOMAIN,
        message: `中国区域配置缺失: ${missingVars.join(', ')}`,
      });
      return false;
    }

    return true;
  }

  /**
   * 验证全球区域配置
   */
  private validateGlobalConfig(): boolean {
    const requiredVars = [
      'GOOGLE_PROJECT_ID',
      'GOOGLE_CLIENT_EMAIL',
      'GOOGLE_PRIVATE_KEY',
      'GOOGLE_STORAGE_BUCKET_NAME',
      'STRIPE_SECRET_KEY',
    ];

    const missingVars = requiredVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
      logError({
        domain: DOMAIN,
        message: `全球区域配置缺失: ${missingVars.join(', ')}`,
      });
      return false;
    }

    return true;
  }

  /**
   * 获取服务配置信息
   */
  public getServiceInfo() {
    const config = this.getRegionConfig();
    return {
      region: config.region,
      regionName: config.name,
      timezone: config.timezone,
      services: config.services,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 记录配置信息
   */
  public logConfiguration() {
    const config = this.getRegionConfig();
    console.log(`🌍 部署区域: ${config.name} (${config.region})`);
    console.log(`🕐 时区: ${config.timezone}`);
    console.log('🔧 服务配置:');
    Object.entries(config.services).forEach(([key, value]) => {
      console.log(`   ${key}: ${value}`);
    });
  }
}

// 导出单例实例
export const envConfig = EnvConfigManager.getInstance();

// 导出便捷函数
export const getDeploymentRegion = () => envConfig.getDeploymentRegion();
export const isChinaRegion = () => envConfig.isChinaRegion();
export const isGlobalRegion = () => envConfig.isGlobalRegion();
export const getRegionConfig = () => envConfig.getRegionConfig();
export const validateEnvironment = () => envConfig.validateEnvironment();
export const getServiceInfo = () => envConfig.getServiceInfo();
