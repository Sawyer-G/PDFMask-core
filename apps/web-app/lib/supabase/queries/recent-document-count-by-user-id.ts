import { Database } from '@pdfredact/shared-types/database';
import { SupabaseClient } from '@supabase/supabase-js';
import { formatISO, subHours } from 'date-fns';

type RecentDocumentCountByUserIdResponse =
  | {
      count: number;
      error?: never;
    }
  | {
      count?: never;
      error: Error;
    };

export const recentDocumentCountByUserId = async ({
  supabase,
  userId,
  hoursAgo = 24,
}: {
  supabase: SupabaseClient<Database>;
  userId: string;
  hoursAgo?: number;
}): Promise<RecentDocumentCountByUserIdResponse> => {
  const { data, error } = await supabase
    .from('documents')
    .select('count', { count: 'exact' })
    .eq('user_id', userId)
    .gte('created_at', formatISO(subHours(new Date(), hoursAgo)))
    .single();

  if (error) {
    return { error };
  }

  return { count: data.count };
};
