export interface SubTierAttributes {
  sub_tier_id: number;
  sub_tier_name: string;
  sub_tier_price: string | number;
  sub_tier_max_barbershops: number;
  sub_tier_max_gallery_photos: number;
  sub_tier_max_gallery_videos: number;
  sub_tier_gallery_video_max_seconds: number;
  sub_tier_max_employees: number;
  sub_tier_max_services: number;
  sub_tier_cover_video_allowed: boolean;
  sub_tier_cover_video_max_seconds: number;
}
