export interface OwnedBarbershop {
  id: number;
  name: string;
  phone: string;
  address: string;
  description: string | null;
  profileUrl: string | null;
  coverUrl: string | null;
  publicCode: string;
  isActive: boolean;
}

export interface OwnedBarbershopDetail extends OwnedBarbershop {
  schedule: Array<{
    dayOfWeek: number;
    openTime: string;
    closeTime: string;
  }>;
  gallery: Array<{
    id: number;
    url: string;
    mediaType: "photo" | "video";
    caption: string | null;
    createdAt: string | null;
  }>;
}
