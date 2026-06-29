import { supabaseServerClient } from '@/lib/supabase/server';
import { createApiResponse } from '@/utils/api-response';
import { DEV_BYPASS_AUTH, getDevUser } from '@/lib/history/dev-auth';

export async function GET() {
  if (DEV_BYPASS_AUTH) {
    const devUser = getDevUser();
    if (devUser) {
      return createApiResponse({
        code: '200-success',
        data: {
          user: devUser,
        },
      });
    }
  }

  const supabase = await supabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    return createApiResponse({
      code: '401-unauthorized',
    });
  }

  return createApiResponse({
    code: '200-success',
    data: {
      user: {
        id: userData.user.id,
        email: userData.user.email,
      },
    },
  });
}
