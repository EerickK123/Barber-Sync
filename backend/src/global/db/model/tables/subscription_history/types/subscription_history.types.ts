export type SubscriptionHistoryAction =
  | "created"
  | "assigned"
  | "renewed"
  | "changed"
  | "expired"
  | "cancelled"
  | "migrated";

export interface SubscriptionHistoryAttributes {
  subscription_history_id?: number;
  subscription_history_admin: number;
  subscription_history_tier: number;
  subscription_history_action: SubscriptionHistoryAction;
  subscription_history_started_at: Date | string;
  subscription_history_expires_at?: Date | string | null;
  subscription_history_actor?: string | null;
  subscription_history_reason?: string | null;
  subscription_history_created_at?: Date | string;
}
