import type React from 'react';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Suspense } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { CONFIG } from '@/config';
import { Metadata } from 'next';
import { ClientProviders } from '@/components/providers/client-providers';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: CONFIG.site.name,
  description: 'Auto-redact sensitive information from your images',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable} antialiased transition-colors`}>
        <ClientProviders>
          <AuthProvider>
            <Suspense fallback={null}>{children}</Suspense>
          </AuthProvider>
        </ClientProviders>
      </body>
    </html>
  );
}
