import { supabaseServerClient } from '@/lib/supabase/server';
import { createApiResponse } from '@/utils/api-response';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { DEV_BYPASS_AUTH, getDevUser } from '@/lib/history/dev-auth';

const paramsSchema = z.object({
  historyId: z.string().uuid(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ historyId: string }> },
) {
  const params = await context.params;
  const parsedParams = paramsSchema.safeParse(params);
  if (!parsedParams.success) {
    return createApiResponse({ code: '400-bad-request' });
  }

  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const devUser = getDevUser();
  // 优先使用真实用户，只有在没有真实用户且启用 BYPASS 时才使用 dev user
  const user = userData.user || (DEV_BYPASS_AUTH ? devUser : null);
  if (!user) {
    return createApiResponse({ code: '401-unauthorized' });
  }

  const { data, error } = await supabase
    .from('file_process_history')
    .select('id')
    .eq('id', parsedParams.data.historyId)
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) {
    return createApiResponse({ code: '500-internal-server-error' });
  }
  if (!data) {
    return createApiResponse({ code: '400-bad-request', publicFacingMessage: 'History not found.' });
  }

  return createApiResponse({
    code: '400-bad-request',
    publicFacingMessage: 'Redaction reports are not yet available. Please stay tuned!',
  });
}
