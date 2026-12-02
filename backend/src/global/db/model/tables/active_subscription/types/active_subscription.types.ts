export interface ActiveSubscriptionAttributes {
  active_subscription_id?: number;
  active_subscription_admin: number;
  active_subscription_tier: number;
  active_subscription_is_active: boolean;
  active_subscription_started_at?: Date;
  active_subscription_expires_at?: Date | string | null;
}
