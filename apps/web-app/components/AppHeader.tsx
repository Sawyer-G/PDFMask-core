'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Sun, Moon, ChevronDown } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalUnsavedChangesPrompt } from '@/contexts/UnsavedChangesPromptContext';
import { RegionSwitchButton } from '@/components/region-switch';
import { CONFIG } from '@/config';
import { isCommercialFeatureEnabled } from '@/lib/commercial/features';

export function AppHeader() {
  const { user, logout, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const unsavedPrompt = useOptionalUnsavedChangesPrompt();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleThemeClick = () => {
    // 使用 resolvedTheme 或 theme 来判断当前主题
    const currentTheme = resolvedTheme || theme;
    // 确保明确设置主题值，不使用 'system'
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  };

  const isActive = (path: string) => pathname === path;

  const navigateWithPrompt = (action: () => void) => {
    if (unsavedPrompt) {
      unsavedPrompt.requestNavigation(action);
    } else {
      action();
    }
  };

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!unsavedPrompt) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || pathname === href) {
      return;
    }
    event.preventDefault();
    navigateWithPrompt(() => router.push(href));
  };

  const handleLoginClick = () => {
    navigateWithPrompt(() => router.push(`/sign-in?from=${encodeURIComponent(pathname)}`));
  };

  const getAvatarContent = () => {
    if (!user?.email) return 'U';
    return user.email[0].toUpperCase();
  };

  // 使用主题色，避免硬编码颜色
  const getAvatarColor = () => 'bg-primary';

  return (
    <header data-role="app-header" className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background transition-colors">
      <nav className="px-6 h-14">
        <div className="flex items-center justify-between relative h-full">
          {/* Left: Logo */}
          <Link href="/" className="flex items-center gap-0 hover:opacity-80 transition-opacity flex-shrink-0 h-full">
            <div className="h-11 flex items-center">
              <Logo height="100%" ratio={5.64} offsetX={-8} className="flex-shrink-0" />
            </div>
            <span className="text-xl font-bold text-foreground whitespace-nowrap leading-none">{CONFIG.site.name}</span>
          </Link>

          {/* Center: Navigation */}
          <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            <Link
              href="/features"
              onClick={(event) => handleNavClick(event, '/features')}
              className={`text-sm transition-colors leading-none ${
                isActive('/features')
                  ? 'text-foreground font-bold border-b-2 border-foreground pb-1'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              产品特色
            </Link>
            {isCommercialFeatureEnabled() && (
              <Link
                href="/pricing"
                onClick={(event) => handleNavClick(event, '/pricing')}
                className={`text-sm transition-colors leading-none ${
                  isActive('/pricing')
                    ? 'text-foreground font-bold border-b-2 border-foreground pb-1'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                定价
              </Link>
            )}
            <Link
              href="/about"
              onClick={(event) => handleNavClick(event, '/about')}
              className={`text-sm transition-colors leading-none ${
                isActive('/about')
                  ? 'text-foreground font-bold border-b-2 border-foreground pb-1'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              关于我们
            </Link>
          </div>

          {/* Right: Theme Toggle + User Avatar OR Login + CTA */}
          {mounted && (
            <div className="flex items-center gap-4 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-muted transition-colors"
                aria-label="主题切换"
                title="主题切换"
                onClick={handleThemeClick}
              >
                {(resolvedTheme || theme) === 'dark' ? (
                <Sun className="h-5 w-5 text-foreground" />
                ) : (
                  <Moon className="h-5 w-5 text-foreground" />
                )}
              </Button>

              <RegionSwitchButton />

              {!isLoading && (
                <>
                  {user ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="flex items-center gap-2 hover:bg-muted">
                          <div
                            className={`h-8 w-8 rounded-full ${getAvatarColor()} flex items-center justify-center text-primary-foreground font-bold text-sm`}
                          >
                            {getAvatarContent()}
                          </div>
                          <ChevronDown className="h-4 w-4 text-muted-foreground hidden md:block" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-popover border-border">
                        {/*<DropdownMenuItem asChild>
                          <Link
                            href="/settings"
                            className="cursor-pointer text-foreground"
                            onClick={(event) => handleNavClick(event, '/settings')}
                          >
                            设置
                          </Link>
                        </DropdownMenuItem>*/}
                        <DropdownMenuItem asChild>
                          <Link
                            href="/workspace/history"
                            className="cursor-pointer text-foreground"
                            onClick={(event) => handleNavClick(event, '/workspace/history')}
                          >
                            处理历史
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-border" />
                        <DropdownMenuItem
                          onClick={() => {
                            void logout();
                          }}
                          className="text-foreground cursor-pointer"
                        >
                          退出登录
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    <>
                      <Button
                        //variant="ghost"
                        onClick={handleLoginClick}
                        className="bg-foreground text-background hover:bg-foreground/90"
                      >
                        登录
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </nav>
    </header>
    );
}

export default AppHeader;
