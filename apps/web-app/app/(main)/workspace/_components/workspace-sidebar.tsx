'use client';

import { FileText, Clock, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, type MouseEvent } from 'react';
import { cn } from '@/lib/utils';
import { CONFIG } from '@/config';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useWorkspaceSidebar } from './workspace-sidebar-context';
import { useUnsavedChangesPrompt } from '@/contexts/UnsavedChangesPromptContext';

type MenuItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

const menuItems: MenuItem[] = [
  {
    href: '/workspace',
    label: '文档处理',
    icon: <FileText className="h-5 w-5" />,
  },
  {
    href: '/workspace/history',
    label: '处理历史',
    icon: <Clock className="h-5 w-5" />,
  },
  {
    href: '/workspace/rules',
    label: '规则管理',
    icon: <Settings className="h-5 w-5" />,
  },
];

export function WorkspaceSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isCollapsed, setIsCollapsed, sidebarWidth } = useWorkspaceSidebar();
  const [showText, setShowText] = useState(true); // 控制文字显示
  const { requestNavigation } = useUnsavedChangesPrompt();

  // 从 context 读取初始状态，同步 showText
  useEffect(() => {
    setShowText(!isCollapsed);
  }, [isCollapsed]);

  // 保存状态到 localStorage
  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);

    if (newState) {
      // 收起时立即隐藏文字
      setShowText(false);
    } else {
      // 展开时延迟显示文字，等待动画完成（300ms）
      setTimeout(() => {
        setShowText(true);
      }, 300);
    }
  };

  // 判断菜单项是否激活
  const isItemActive = (item: MenuItem) => {
    if (pathname === item.href) {
      return true;
    }
    // 编辑器页面应该高亮"文档处理"
    if (item.href === '/workspace' && pathname.startsWith('/workspace/editor')) {
      return true;
    }
    return false;
  };

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || href === pathname) {
      return;
    }
    event.preventDefault();
    requestNavigation(() => {
      router.push(href);
    });
  };

  return (
    <aside
      className={cn(
        'fixed left-0 border-r border-border bg-muted transition-all duration-300 overflow-hidden z-40',
        isCollapsed ? 'w-16' : 'w-64'
      )}
      style={{
        top: `${CONFIG.layout.headerHeight}px`,
        height: `calc(100vh - ${CONFIG.layout.headerHeight}px)`,
        width: `${sidebarWidth}px`,
      }}
    >
      <div className={cn('p-6', isCollapsed && 'px-3')}>
        {/* 折叠/展开按钮 */}
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={toggleCollapse}
            className={cn(
              'p-2 rounded-lg transition-colors hover:bg-muted-foreground/10',
              'text-muted-foreground hover:text-foreground'
            )}
            aria-label={isCollapsed ? '展开侧边栏' : '收起侧边栏'}
          >
            {isCollapsed ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* 菜单项 */}
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const isActive = isItemActive(item);
            const menuItem = (
              <Link
                key={item.href}
                href={item.href}
                onClick={(event) => handleNavClick(event, item.href)}
                className={cn(
                  'flex items-center rounded-lg transition-colors',
                  isCollapsed ? 'justify-center px-2 py-3' : 'gap-3 px-4 py-3',
                  isActive
                    ? 'bg-foreground text-background font-medium'
                    : 'text-muted-foreground hover:bg-muted'
                )}
              >
                {item.icon}
                {!isCollapsed && (
                  <span
                    className={cn(
                      'transition-all duration-200 whitespace-nowrap',
                      showText ? 'opacity-100 max-w-full' : 'opacity-0 max-w-0 overflow-hidden'
                    )}
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            );

            // 收起状态下显示 Tooltip
            if (isCollapsed) {
              return (
                <Tooltip key={item.href} delayDuration={300}>
                  <TooltipTrigger asChild>{menuItem}</TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return menuItem;
          })}
        </nav>
      </div>
    </aside>
  );
}
