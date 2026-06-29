import type React from 'react';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
// import { Analytics } from '@vercel/analytics/next';
import { Suspense } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { AuthProvider } from '@/contexts/AuthContext';
import { generateMetadata } from '@/utils/metadata';
import { ClientProviders } from '@/components/providers/client-providers';
import { CONFIG } from '@/config';
import '@/app/globals.css';
import { UnsavedChangesProvider } from '@/contexts/UnsavedChangesPromptContext';

export const metadata = generateMetadata();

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
            <UnsavedChangesProvider>
              <Suspense fallback={null}>
                <AppHeader />
                <div style={{ paddingTop: `${CONFIG.layout.headerHeight}px` }}>
                  {children}
                </div>
                {/* <Analytics /> */}
              </Suspense>
            </UnsavedChangesProvider>
          </AuthProvider>
        </ClientProviders>
      </body>
    </html>
  );
}
