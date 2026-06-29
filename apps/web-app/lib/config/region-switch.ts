/**
 * 区域切换工具函数
 * 用于处理不同部署区域之间的切换逻辑
 */

export type DeploymentRegion = 'global' | 'china';

/**
 * 获取当前部署区域
 * 优先使用环境变量（通过 next.config.mjs 映射的 NEXT_PUBLIC_DEPLOYMENT_REGION），
 * 如果没有则尝试从 URL 推断
 */
export function getCurrentRegion(): DeploymentRegion {
  if (typeof window === 'undefined') {
    // 服务端环境，直接使用 DEPLOYMENT_REGION
    const region = process.env.DEPLOYMENT_REGION as DeploymentRegion | undefined;
    return region === 'china' || region === 'global' ? region : 'global';
  }

  // 客户端环境，优先使用 NEXT_PUBLIC_DEPLOYMENT_REGION
  // 这个变量通过 next.config.mjs 从 DEPLOYMENT_REGION 映射而来
  const region = process.env.NEXT_PUBLIC_DEPLOYMENT_REGION as DeploymentRegion | undefined;
  if (region === 'china' || region === 'global') {
    return region;
  }

  // 如果环境变量未配置，尝试从当前 URL 推断
  const { hostname } = window.location;
  const chinaUrl = process.env.NEXT_PUBLIC_CHINA_REGION_URL;
  const globalUrl = process.env.NEXT_PUBLIC_GLOBAL_REGION_URL;

  if (chinaUrl && globalUrl) {
    try {
      const chinaHost = new URL(chinaUrl).hostname;
      const globalHost = new URL(globalUrl).hostname;

      // 如果当前 hostname 匹配中国区域 URL，返回 china
      if (hostname === chinaHost || hostname.includes(chinaHost.replace('www.', ''))) {
        return 'china';
      }
      // 如果当前 hostname 匹配全球区域 URL，返回 global
      if (hostname === globalHost || hostname.includes(globalHost.replace('www.', ''))) {
        return 'global';
      }
    } catch (e) {
      // URL 解析失败，使用默认值
      // eslint-disable-next-line no-console
      console.warn('无法从 URL 推断区域，使用默认值 global', e);
    }
  }

  return 'global';
}

/**
 * 获取另一个区域的 URL
 */
export function getAlternativeRegionUrl(): string | null {
  const currentRegion = getCurrentRegion();
  const chinaUrl = process.env.NEXT_PUBLIC_CHINA_REGION_URL;
  const globalUrl = process.env.NEXT_PUBLIC_GLOBAL_REGION_URL;

  if (currentRegion === 'china') {
    // 当前是中国区域，返回全球区域 URL
    return globalUrl || null;
  }
  // 当前是全球区域，返回中国区域 URL
  return chinaUrl || null;
}

/**
 * 获取当前区域的名称
 */
export function getCurrentRegionName(): string {
  const region = getCurrentRegion();
  return region === 'china' ? 'China' : 'Global';
}

/**
 * 获取另一个区域的名称
 */
export function getAlternativeRegionName(): string {
  const region = getCurrentRegion();
  return region === 'china' ? 'Global' : 'China';
}

/**
 * 构建区域切换的目标 URL
 * 保留当前路径、查询参数和 hash
 */
export function buildRegionSwitchUrl(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const alternativeUrl = getAlternativeRegionUrl();
  if (!alternativeUrl) {
    return null;
  }

  // 获取当前路径、查询参数和 hash
  const currentPath = window.location.pathname;
  const currentSearch = window.location.search;
  const currentHash = window.location.hash;

  // 构建完整的目标 URL
  const targetUrl = `${alternativeUrl}${currentPath}${currentSearch}${currentHash}`;

  return targetUrl;
}

/**
 * 执行区域切换
 */
export function switchRegion(): void {
  const targetUrl = buildRegionSwitchUrl();
  if (!targetUrl) {
    // eslint-disable-next-line no-console
    console.warn('无法获取目标区域 URL，请检查环境变量配置');
    return;
  }

  // 执行跳转
  window.location.href = targetUrl;
}

/**
 * 检查是否配置了区域切换功能
 */
export function isRegionSwitchEnabled(): boolean {
  const chinaUrl = process.env.NEXT_PUBLIC_CHINA_REGION_URL;
  const globalUrl = process.env.NEXT_PUBLIC_GLOBAL_REGION_URL;
  return !!(chinaUrl && globalUrl);
}
