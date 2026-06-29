import { MergeDeep } from 'type-fest';
import { AiModel } from './ai-model';
import { Database as DatabaseGenerated } from './database-generated';
import { SubscriptionStatus } from './subscription-status';

export type { Json } from './database-generated';

// Override the type for a specific column in a view:
export type Database = MergeDeep<
  DatabaseGenerated,
  {
    public: {
      Tables: {
        documents: {
          Row: {
            ai_model: AiModel;
          };
          Insert: {
            ai_model?: AiModel;
          };
          Update: {
            ai_model?: AiModel;
          };
        };
        subscriptions: {
          Row: {
            status: SubscriptionStatus | null;
          };
          Insert: {
            status?: SubscriptionStatus | null;
          };
          Update: {
            status?: SubscriptionStatus | null;
          };
        };
      };
    };
  }
>;

export type DocumentRecord = Database['public']['Tables']['documents']['Row'];
export type DocumentInsert = Database['public']['Tables']['documents']['Insert'];
export type Subscription = Database['public']['Tables']['subscriptions']['Row'];
export type FileProcessHistory = Database['public']['Tables']['file_process_history']['Row'];
export type FileProcessHistoryInsert = Database['public']['Tables']['file_process_history']['Insert'];
export type FileProcessHistoryUpdate = Database['public']['Tables']['file_process_history']['Update'];
export type FileProcessArtifact = Database['public']['Tables']['file_process_artifacts']['Row'];
export type FileProcessArtifactInsert = Database['public']['Tables']['file_process_artifacts']['Insert'];
export type FileProcessArtifactUpdate = Database['public']['Tables']['file_process_artifacts']['Update'];
export type FileProcessStatus = Database['public']['Enums']['file_process_status'];
export type FileProcessArtifactType = Database['public']['Enums']['file_process_artifact_type'];
export type FileStorageProvider = Database['public']['Enums']['file_storage_provider'];
export type HistoryStatsRow =
  Database['public']['Functions']['get_history_stats']['Returns'][number];
