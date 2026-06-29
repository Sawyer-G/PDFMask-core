import { z } from 'zod';

const optionalNonEmptyString = z.string().min(1).optional();
const optionalUrl = z.string().url().optional();

const ENV_SCHEMA = z.object({
  OPENAI_API_KEY: optionalNonEmptyString,
  OPENAI_MODEL: z.string().optional(),
  OPENAI_BASE_URL: optionalUrl,

  GOOGLE_APPLICATION_CREDENTIALS: optionalNonEmptyString,
  GOOGLE_PROJECT_ID: optionalNonEmptyString,
  GOOGLE_PRIVATE_KEY_ID: optionalNonEmptyString,
  GOOGLE_PRIVATE_KEY: optionalNonEmptyString,
  GOOGLE_CLIENT_EMAIL: optionalNonEmptyString,
  GOOGLE_CLIENT_ID: optionalNonEmptyString,
  GOOGLE_CLIENT_X509_CERT_URL: optionalUrl,
  GOOGLE_STORAGE_BUCKET_NAME: optionalNonEmptyString,

  ALIYUN_OCR_ACCESS_KEY_ID: z.string().optional(),
  ALIYUN_OCR_ACCESS_KEY_SECRET: z.string().optional(),
  ALIYUN_OCR_ENDPOINT: z.string().optional(),
  ALIYUN_OCR_REGION: z.string().optional(),

  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmptyString,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmptyString,

  NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
  NEXT_PUBLIC_POSTHOG_HOST: optionalUrl,

  DISCORD_WEBHOOK_URL: optionalUrl,

  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optionalNonEmptyString,
  STRIPE_SECRET_KEY: optionalNonEmptyString,
  STRIPE_WEBHOOK_SECRET: optionalNonEmptyString,

  NEXT_PUBLIC_STRIPE_PRICE_ID_PLUS: optionalNonEmptyString,
  NEXT_PUBLIC_STRIPE_PRICE_ID_PRO: optionalNonEmptyString,
  NEXT_PUBLIC_STRIPE_PRICE_ID_BUSINESS: optionalNonEmptyString,

  NEXT_PUBLIC_GOOGLE_AUTH_CLIENT_ID: optionalNonEmptyString,
  SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET: optionalNonEmptyString,
  NEXT_PUBLIC_GOOGLE_AUTH_CALLBACK_URL: optionalUrl,

  AI_PROMPT: optionalNonEmptyString,

  NEXT_PUBLIC_SITE_BASE_URL: optionalUrl,
  NEXT_PUBLIC_SITE_NAME: z.string().optional(),
  NEXT_PUBLIC_SITE_DESCRIPTION: z.string().optional(),
  NEXT_PUBLIC_PDF_CREATOR_TAG: z.string().optional(),
  NEXT_PUBLIC_SUPPORT_EMAIL: z.string().optional(),
  NEXT_PUBLIC_GITHUB_REPO_URL: optionalUrl,
  NEXT_PUBLIC_ICP_FILING_NUMBER: z.string().optional(),
  NEXT_PUBLIC_DEMO_VIDEO_URL: optionalUrl,

  COMMERCIAL_MODULE_ENABLED: z.enum(['true', 'false']).optional(),
  NEXT_PUBLIC_COMMERCIAL_MODULE_ENABLED: z.enum(['true', 'false']).optional(),

  DEPLOYMENT_REGION: z.enum(['global', 'china']).default('global'),
  NEXT_PUBLIC_DEPLOYMENT_REGION: z.enum(['global', 'china']).optional(),
  NEXT_PUBLIC_CHINA_REGION_URL: optionalUrl,
  NEXT_PUBLIC_GLOBAL_REGION_URL: optionalUrl,

  NODE_ENV: z.enum(['development', 'production']).default('development'),
  USE_MOCK_LLM: z.string().optional(),
  DAILY_REQUEST_LIMIT: z.string().optional(),
});

type Env = z.infer<typeof ENV_SCHEMA>;

declare global {
  namespace NodeJS {
    interface ProcessEnv extends Env {}
  }
}

export {};
