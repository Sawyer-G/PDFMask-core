import { supabaseServerClient } from '@/lib/supabase/server';
import { HistoryStatsRow } from '@pdfredact/shared-types/database';
import { createApiResponse } from '@/utils/api-response';
import { LogDomain, logApiError } from '@/utils/logger';
import { NextRequest } from 'next/server';
import { DEV_BYPASS_AUTH, getDevUser } from '@/lib/history/dev-auth';

const DOMAIN: LogDomain = 'api-history-stats';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function GET(_request: NextRequest) {
  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  const user = DEV_BYPASS_AUTH ? devUser : userData.user;

  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  const { data, error } = await supabase.rpc('get_history_stats');
  if (error) {
    logApiError({ domain: DOMAIN, message: 'Failed to load history stats', error, request: _request });
    return createApiResponse({ code: '500-internal-server-error' });
  }

  const stats: HistoryStatsRow | undefined = Array.isArray(data) ? data[0] : undefined;

  return createApiResponse({
    code: '200-success',
    data: {
      totalFiles: stats?.total_files ?? 0,
      totalEntities: stats?.total_sensitive ?? 0,
    },
  });
}
