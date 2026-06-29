'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { PHProvider } from '@/components/providers/posthog';
import { ThemeProvider } from '@/components/theme-provider';
import dynamic from 'next/dynamic';
import { CONFIG } from '@/config';

// Mantine styles and providers
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/notifications/styles.css';
import { Notifications } from '@mantine/notifications';
import { ModalsProvider } from '@mantine/modals';
import { shadcnTheme } from '@/theme';
import { cssVariableResolver } from '@/theme/css-variable-resolver';
import '@/theme/style.css';
import '@/theme/shadcn-style.css';

const PostHogPageView = dynamic(() => import('@/components/providers/posthog-page-view'), {
  ssr: false,
});

export function ClientProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
      storageKey="pdfredact-theme"
    >
    <PHProvider>
      <PostHogPageView />
        <MantineProvider theme={shadcnTheme} cssVariablesResolver={cssVariableResolver}>
          <Notifications position="top-center" />
          <ModalsProvider modalProps={{ centered: true }}>
      <GoogleOAuthProvider clientId={CONFIG.auth.google.clientId}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </GoogleOAuthProvider>
          </ModalsProvider>
        </MantineProvider>
    </PHProvider>
    </ThemeProvider>
  );
}
