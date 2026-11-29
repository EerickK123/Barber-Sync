export interface BarbershopGalleryAttributes {
  gallery_id?: number;
  gallery_barbershop: number;
  gallery_url: string;
  gallery_media_type: "photo" | "video";
  gallery_caption?: string | null;
  gallery_created_at?: Date;
}