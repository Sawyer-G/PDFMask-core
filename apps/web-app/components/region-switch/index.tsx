'use client';

import { Globe, Globe2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  getCurrentRegion,
  getAlternativeRegionName,
  buildRegionSwitchUrl,
  switchRegion,
  isRegionSwitchEnabled,
} from '@/lib/config/region-switch';
import { useOptionalUnsavedChangesPrompt } from '@/contexts/UnsavedChangesPromptContext';
import { useState, useEffect } from 'react';

/**
 * 区域切换按钮组件
 * 显示当前区域标识，点击后跳转到另一个区域的站点
 */
export function RegionSwitchButton() {
  const [mounted, setMounted] = useState(false);
  const [currentRegion, setCurrentRegion] = useState<'global' | 'china'>('global');
  const [alternativeRegionName, setAlternativeRegionName] = useState('Global');
  const [isEnabled, setIsEnabled] = useState(false);
  const unsavedPrompt = useOptionalUnsavedChangesPrompt();

  useEffect(() => {
    setMounted(true);
    const region = getCurrentRegion();
    setCurrentRegion(region);
    setAlternativeRegionName(getAlternativeRegionName());
    setIsEnabled(isRegionSwitchEnabled());
  }, []);

  // 如果未启用区域切换功能，不显示按钮
  if (!mounted || !isEnabled) {
    return null;
  }

  const handleClick = () => {
    const targetUrl = buildRegionSwitchUrl();
    if (!targetUrl) {
      // eslint-disable-next-line no-console
      console.warn('无法获取目标区域 URL');
      return;
    }

    // 如果有未保存的更改，先提示用户
    if (unsavedPrompt) {
      unsavedPrompt.requestNavigation(() => {
        switchRegion();
      });
    } else {
      switchRegion();
    }
  };

  const tooltipText = `切换到 ${alternativeRegionName} 站点`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-muted transition-colors"
          aria-label={tooltipText}
          onClick={handleClick}
        >
          {currentRegion === 'china' ? (
            <Globe className="h-5 w-5 text-foreground" />
          ) : (
            <Globe2 className="h-5 w-5 text-foreground" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>{tooltipText}</p>
      </TooltipContent>
    </Tooltip>
  );
}
