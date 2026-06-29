'use client';

import type React from 'react';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONFIG } from '@/config';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Logo } from '@/components/logo';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';

const NAME_REGEX = /^[A-Za-z0-9_\-\s·.\u4e00-\u9fa5]+$/;
const signUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, '昵称至少需要 2 个字符')
      .max(32, '昵称最多 32 个字符')
      .regex(NAME_REGEX, '昵称只允许中英文、数字、空格以及常见符号 - _ · .'),
    email: z
      .string()
      .trim()
      .email('邮箱格式不正确')
      .max(254, '邮箱长度过长'),
    password: z
      .string()
      .min(8, '密码长度至少 8 位')
      .max(128, '密码长度过长')
      .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, '密码需包含字母和数字'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: '两次密码输入不一致',
  });

export default function SignUpPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const parsed = signUpSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? '输入内容不合法');
      return;
    }
    if (!agreed) {
      setError('请阅读并同意用户协议');
      return;
    }

    setIsLoading(true);

    try {
      const sanitized = {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
      };
      const { emailConfirmed } = await register(sanitized);
      if (emailConfirmed) {
      router.push('/');
      } else {
        setSuccessMessage('注册成功，请前往邮箱完成验证后再登录。');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <Link href="/" className="flex items-center">
            <Logo height={40} />
            <span className="text-2xl font-bold text-foreground">{CONFIG.site.name}</span>
          </Link>
        </div>

        {/* Register Card */}
        <div className="bg-card border border-border rounded-lg p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-foreground mb-6 text-center">创建账号</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name Input */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-muted-foreground mb-2">
                昵称
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="用来展示在个人中心"
                className="w-full px-4 py-2 border border-input rounded-lg bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              />
            </div>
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
                className="w-full px-4 py-2 border border-input rounded-lg bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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
                placeholder="至少8位，包含字母和数字"
                className="w-full px-4 py-2 border border-input rounded-lg bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring pr-12"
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

            {/* Confirm Password Input */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-muted-foreground mb-2"
              >
                确认密码
              </label>
              <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="再次输入密码"
                className="w-full px-4 py-2 border border-input rounded-lg bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring pr-12"
                required
              />
                <button
                  type="button"
                  className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? '隐藏确认密码' : '显示确认密码'}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Agreement Checkbox */}
            <div className="flex items-start gap-2">
              <input
                id="agreed"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-input focus:ring-ring"
              />
              <label htmlFor="agreed" className="text-sm text-muted-foreground">
                我已阅读并同意
                <Link href="/user-agreement" className="text-foreground hover:underline ml-1" target="_blank" rel="noreferrer">
                  用户协议
                </Link>
              </label>
            </div>

            {/* Feedback */}
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg p-3">
                {error}
              </div>
            )}
            {!error && successMessage && (
              <div className="text-sm text-emerald-600 bg-emerald-600/10 border border-emerald-600 rounded-lg p-3">
                {successMessage}
              </div>
            )}

            {/* Register Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '注册中...' : '注册并登录'}
            </Button>
          </form>

          {/* Login Link */}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            已有账号？
            <Link href="/sign-in" className="text-foreground font-medium hover:underline ml-1">
              登录
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
