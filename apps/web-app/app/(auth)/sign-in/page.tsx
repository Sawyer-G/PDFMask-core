'use client';

import type React from 'react';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CONFIG } from '@/config';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Logo } from '@/components/logo';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';

const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .email('邮箱格式不正确')
    .max(254, '邮箱长度过长'),
  password: z
    .string()
    .min(8, '密码长度至少8位')
    .max(128, '密码长度过长')
    .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, '密码需包含字母和数字'),
});

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? '输入内容不合法');
      return;
    }

    setIsLoading(true);

    try {
      await login(parsed.data.email, parsed.data.password);
      // Redirect to previous page or home
      const from = searchParams.get('from') || '/';
      router.push(from);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '登录失败，请重试';
      // Handle specific Supabase auth errors
      if (errorMessage.includes('email not confirmed') || errorMessage.includes('Email not confirmed')) {
        setError('邮箱尚未验证，请查收邮件并点击验证链接。如未收到邮件，请检查垃圾邮件箱。');
      } else if (errorMessage.includes('Invalid login credentials')) {
        setError('邮箱或密码错误');
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Link href="/" className="flex items-center">
            <Logo height={40} />
            <span className="text-2xl font-bold text-foreground">{CONFIG.site.name}</span>
          </Link>
        </div>

        {/* Login Card */}
        <div className="bg-card border border-border rounded-lg p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-foreground mb-6 text-center">欢迎回来</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-muted-foreground mb-2">
                邮箱
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@example.com"
                className="w-full px-4 py-2 border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              />
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-muted-foreground mb-2">
                密码
              </label>
              <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-4 py-2 border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring pr-12"
                required
              />
                <button
                  type="button"
                  className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg p-3">
                {error}
              </div>
            )}

            {/* Login Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '登录中...' : '登录'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            登录即表示您已阅读并同意
            <Link href="/user-agreement" className="text-foreground font-medium hover:underline ml-1" target="_blank" rel="noreferrer">
              用户协议
            </Link>
            。
          </p>

          {/* Register Link */}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            还没有账号？
            <Link href="/sign-up" className="text-foreground font-medium hover:underline ml-1">
              注册
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
