import type { GalleryMediaType } from "../../../../../global/lib/multer/gallery-upload";

export interface GalleryUploadFile extends Express.Multer.File {
  duration?: number;
}

export interface GalleryUploadResult {
  id: number;
  url: string;
  mediaType: GalleryMediaType;
}

export interface GalleryMutationResult extends GalleryUploadResult {
  caption: string | null;
  cleanupPending: boolean;
}

export interface GalleryDeleteResult {
  deleted: boolean;
  cleanupPending: boolean;
}
