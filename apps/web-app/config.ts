import type { MantineSize } from '@mantine/core';

type Social = {
  url: string;
  handle: string;
};

export const CONFIG: {
  site: {
    url: string;
    name: string;
    description: string;
    version: string;
    pdfCreatorTag: string;
  };
  dailyRequestLimit: number;
  support: {
    email: string;
  };
  layout: {
    headerHeight: number;
    footerHeight: number;
    sidebarWidth: number;
    mobileBreakpoint: MantineSize;
    containerSize: MantineSize;
    zIndex: {
      hoverOverBox: number;
      mobileFooter: number;
    };
  };
  devLimits: {
    enabled: boolean;
    maxFileSizeBytes: number;
    maxPages: number;
    maxDailyUploads: number;
  };
  google: {
    storageBucketName: string;
  };
  auth: {
    google: {
      clientId: string;
      callbackUrl: string;
    };
  };
  github: {
    repoUrl: string;
  };
  social: {
    x: Social;
    github: Social;
  };
  icon: {
    size: {
      xs: number;
      sm: number;
      md: number;
      lg: number;
      xl: number;
    };
  };
  localStorageKey: {};
  icp: {
    filingNumber: string;
  };
} = {
  site: {
    version: '0.0.1',
    url: process.env.NEXT_PUBLIC_SITE_BASE_URL ?? 'http://localhost:3000',
    name: process.env.NEXT_PUBLIC_SITE_NAME ?? 'PDFMask',
    description:
      process.env.NEXT_PUBLIC_SITE_DESCRIPTION ??
      'AI-powered PDF redaction tool. Automatically detect and redact sensitive information from your documents. Secure, fast, and privacy-focused.',
    pdfCreatorTag:
      process.env.NEXT_PUBLIC_PDF_CREATOR_TAG ??
      process.env.NEXT_PUBLIC_SITE_NAME ??
      'PDFMask',
  },
  dailyRequestLimit: Number(process.env.DAILY_REQUEST_LIMIT ?? '100'),
  support: {
    email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@example.com',
  },
  devLimits: {
    enabled: process.env.NEXT_PUBLIC_DEV_UPLOAD_LIMITS === 'true',
    maxFileSizeBytes: 10 * 1024 ** 2,
    maxPages: 10,
    maxDailyUploads: 10,
  },
  github: {
    repoUrl: process.env.NEXT_PUBLIC_GITHUB_REPO_URL ?? 'https://github.com/your-org/pdfmask',
  },
  google: {
    storageBucketName: process.env.GOOGLE_STORAGE_BUCKET_NAME ?? '',
  },
  layout: {
    headerHeight: 56, // h-14 = 3.5rem = 56px
    footerHeight: 64,
    sidebarWidth: 256, // w-64 = 16rem = 256px
    mobileBreakpoint: 'lg',
    containerSize: 'xl',
    zIndex: {
      hoverOverBox: 10,
      mobileFooter: 2,
    },
  },
  // products 配置已移至商业模块 (apps/web-app-commercial/lib/config/commercial.ts)
  icon: {
    size: {
      xs: 16,
      sm: 21,
      md: 26,
      lg: 32,
      xl: 40,
    },
  },
  localStorageKey: {},
  auth: {
    google: {
      // 同步更新 Supabase Dashboard > Authentication > Providers 中的 Google OAuth 配置
      clientId: process.env.NEXT_PUBLIC_GOOGLE_AUTH_CLIENT_ID ?? '',
      callbackUrl: process.env.NEXT_PUBLIC_GOOGLE_AUTH_CALLBACK_URL ?? '',
    },
  },
  social: {
    x: {
      url: process.env.NEXT_PUBLIC_SOCIAL_X_URL ?? '',
      handle: process.env.NEXT_PUBLIC_SOCIAL_X_HANDLE ?? '',
    },
    github: {
      url: process.env.NEXT_PUBLIC_SOCIAL_GITHUB_URL ?? process.env.NEXT_PUBLIC_GITHUB_REPO_URL ?? '',
      handle: process.env.NEXT_PUBLIC_SOCIAL_GITHUB_HANDLE ?? '',
    },
  },
  icp: {
    filingNumber: process.env.NEXT_PUBLIC_ICP_FILING_NUMBER ?? '',
  },
} as const;
