import { redirect } from 'next/navigation';
import { ReactNode } from 'react';
import { supabaseServerClient } from '@/lib/supabase/server';
import { WorkspaceLayoutClient } from './_components/workspace-layout-client';

const SIGN_IN_ROUTE = '/sign-in';
const WORKSPACE_ROOT = '/workspace';

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const supabase = await supabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`${SIGN_IN_ROUTE}?from=${encodeURIComponent(WORKSPACE_ROOT)}`);
  }

  return <WorkspaceLayoutClient>{children}</WorkspaceLayoutClient>;
}
