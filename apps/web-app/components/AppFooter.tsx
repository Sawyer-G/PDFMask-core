'use client';

import { CONFIG } from '@/config';

type AppFooterProps = {
  variant?: 'full' | 'simple';
};

export function AppFooter(_props: AppFooterProps = {}): JSX.Element {
  return (
    <footer className="border-t border-border py-8 bg-background">
      <div className="mx-auto max-w-7xl px-6">
        <p className="text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {CONFIG.site.name}. All rights reserved.
        </p>
        {CONFIG.icp.filingNumber ? (
          <p className="text-center text-sm text-muted-foreground">{CONFIG.icp.filingNumber}</p>
        ) : null}
      </div>
    </footer>
  );
}

export default AppFooter;
