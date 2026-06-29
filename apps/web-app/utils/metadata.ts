import { CONFIG } from '@/config';
import type { Metadata } from 'next';
import { isDevelopment } from './is-development';
import { pageTitle } from './page-title';

export const openGraph: Metadata['openGraph'] = {
  title: isDevelopment ? `[DEV] ${CONFIG.site.name}` : CONFIG.site.name,
  description: CONFIG.site.description,
  type: 'website',
  url: CONFIG.site.url,
  siteName: CONFIG.site.name,
  images: [
    {
      url: `${CONFIG.site.url}/og-image.jpg`,
      width: 1200,
      height: 630,
      alt: `${CONFIG.site.name} - PDF Redaction Tool`,
    },
  ],
};

export const generateMetadata = (metadata: Metadata = {}): Metadata => ({
  title: metadata.title ? pageTitle(metadata.title) : pageTitle(CONFIG.site.name),
  description: CONFIG.site.description,
  keywords: [CONFIG.site.name, 'PDF', 'Redaction', 'Sensitive Information', 'Privacy', 'AI', 'OCR'].join(', '),
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph,
  twitter: {
    card: 'summary_large_image',
    title: CONFIG.site.name,
    description: CONFIG.site.description,
    ...(CONFIG.social.x.handle ? { creator: CONFIG.social.x.handle } : {}),
    images: [`${CONFIG.site.url}/og-image.jpg`],
  },
  ...metadata,
});
