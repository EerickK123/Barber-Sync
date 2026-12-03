import type { Transaction } from "sequelize";
import { db_pool } from "../../../../../global/db/config/db-config";
import {
  assertSubscriptionFeature,
  throwErrorHelper,
} from "../../../../../global/helpers";
import { removeGalleryAsset } from "../../../../../global/lib/multer/gallery-upload";
import type { GalleryMediaType } from "../../../../../global/lib/multer/gallery-upload";
import type {
  GalleryDeleteResult,
  GalleryMutationResult,
  GalleryUploadFile,
  GalleryUploadResult,
} from "../types/upload_barbershop_gallery.types";
import {
  findAdminIdByUserUuid,
  findBarbershopGalleryItem,
  findOwnedBarbershop,
  insertBarbershopGalleryItem,
} from "../model/upload_barbershop_gallery.model";

export const uploadBarbershopGalleryService = async (
  userUuid: string,
  barbershopId: number,
  mediaType: GalleryMediaType,
  file: GalleryUploadFile,
): Promise<GalleryUploadResult> => {
  const transaction = await db_pool.transaction();
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const ownsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
    );
    if (!ownsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    await assertSubscriptionFeature(
      { adminId, barbershopId },
      mediaType === "photo" ? "galleryPhotos" : "galleryVideos",
      {
        transaction,
        verifiedDurationSeconds: file.duration,
      },
    );

    const stillOwnsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
      true,
    );
    if (!stillOwnsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const galleryItem = await insertBarbershopGalleryItem(
      barbershopId,
      file.path,
      mediaType,
      transaction,
    );
    const galleryId = galleryItem.getDataValue("gallery_id");
    if (!galleryId) {
      return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.SAVE_FAILED", 500);
    }

    await transaction.commit();
    return {
      id: galleryId,
      url: file.path,
      mediaType,
    };
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

export const updateBarbershopGalleryCaptionService = async (
  userUuid: string,
  barbershopId: number,
  galleryId: number,
  caption: string | null,
): Promise<GalleryMutationResult> => {
  const transaction = await db_pool.transaction();
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const ownsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
    );
    if (!ownsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const item = await findBarbershopGalleryItem(
      barbershopId,
      galleryId,
      transaction,
      true,
    );
    if (!item) {
      return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.NOT_FOUND", 404);
    }

    await item.update({ gallery_caption: caption }, { transaction });
    await transaction.commit();

    return {
      id: Number(item.getDataValue("gallery_id")),
      url: String(item.getDataValue("gallery_url")),
      mediaType: item.getDataValue("gallery_media_type") as GalleryMediaType,
      caption: item.getDataValue("gallery_caption") as string | null,
      cleanupPending: false,
    };
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

export const replaceBarbershopGalleryMediaService = async (
  userUuid: string,
  barbershopId: number,
  galleryId: number,
  mediaType: GalleryMediaType,
  file: GalleryUploadFile,
): Promise<GalleryMutationResult> => {
  const transaction = await db_pool.transaction();
  let oldUrl: string | null = null;
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const ownsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
    );
    if (!ownsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const item = await findBarbershopGalleryItem(
      barbershopId,
      galleryId,
      transaction,
    );
    if (!item) {
      return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.NOT_FOUND", 404);
    }
    if (item.getDataValue("gallery_media_type") !== mediaType) {
      return throwErrorHelper(
        "ERROR.BARBERSHOP_GALLERY.MEDIA_TYPE_MISMATCH",
        409,
      );
    }

    await assertSubscriptionFeature(
      { adminId, barbershopId },
      mediaType === "photo" ? "galleryPhotos" : "galleryVideos",
      {
        transaction,
        verifiedDurationSeconds: file.duration,
        replacingExistingResource: true,
      },
    );

    const stillOwnsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
      true,
    );
    if (!stillOwnsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const lockedItem = await findBarbershopGalleryItem(
      barbershopId,
      galleryId,
      transaction,
      true,
    );
    if (!lockedItem) {
      return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.NOT_FOUND", 404);
    }
    if (lockedItem.getDataValue("gallery_media_type") !== mediaType) {
      return throwErrorHelper(
        "ERROR.BARBERSHOP_GALLERY.MEDIA_TYPE_MISMATCH",
        409,
      );
    }

    oldUrl = String(lockedItem.getDataValue("gallery_url"));
    await lockedItem.update({ gallery_url: file.path }, { transaction });
    await transaction.commit();

    const cleanupPending = !(await cleanupPreviousGalleryAsset(
      oldUrl,
      barbershopId,
      mediaType,
      galleryId,
    ));

    return {
      id: galleryId,
      url: file.path,
      mediaType,
      caption:
        (lockedItem.getDataValue("gallery_caption") as string | null) ?? null,
      cleanupPending,
    };
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

export const deleteBarbershopGalleryMediaService = async (
  userUuid: string,
  barbershopId: number,
  galleryId: number,
): Promise<GalleryDeleteResult> => {
  const transaction = await db_pool.transaction();
  let oldUrl: string | null = null;
  let mediaType: GalleryMediaType | null = null;
  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const ownsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
    );
    if (!ownsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const item = await findBarbershopGalleryItem(
      barbershopId,
      galleryId,
      transaction,
      true,
    );
    if (!item) {
      return throwErrorHelper("ERROR.BARBERSHOP_GALLERY.NOT_FOUND", 404);
    }

    oldUrl = String(item.getDataValue("gallery_url"));
    mediaType = item.getDataValue("gallery_media_type") as GalleryMediaType;
    await item.destroy({ transaction });
    await transaction.commit();

    const cleanupPending = !(await cleanupPreviousGalleryAsset(
      oldUrl,
      barbershopId,
      mediaType,
      galleryId,
    ));
    return { deleted: true, cleanupPending };
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

const cleanupPreviousGalleryAsset = async (
  url: string,
  barbershopId: number,
  mediaType: GalleryMediaType,
  galleryId: number,
): Promise<boolean> => {
  const publicId = getGalleryAssetPublicId(url, barbershopId, mediaType);
  if (!publicId) {
    console.error(
      `No se pudo determinar el public_id del asset de galería ${galleryId}.`,
    );
    return false;
  }

  try {
    await removeGalleryAsset(publicId, mediaType);
    return true;
  } catch (error) {
    console.error(
      `No se pudo limpiar el asset anterior de galería ${galleryId}:`,
      error,
    );
    return false;
  }
};

const getGalleryAssetPublicId = (
  assetUrl: string,
  barbershopId: number,
  mediaType: GalleryMediaType,
): string | null => {
  let url: URL;
  try {
    url = new URL(assetUrl);
  } catch {
    return null;
  }

  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".cloudinary.com")
  ) {
    return null;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  const rootIndex = segments.indexOf("barbernow");
  if (rootIndex === -1) return null;

  const assetPath = segments.slice(rootIndex);
  const expectedFolder = mediaType === "photo" ? "pictures" : "video";
  if (
    assetPath[0] !== "barbernow" ||
    assetPath[1] !== "barbershops" ||
    !assetPath[2]?.startsWith(`${barbershopId}_`) ||
    assetPath[3] !== "gallery" ||
    assetPath[4] !== expectedFolder ||
    assetPath.length < 6
  ) {
    return null;
  }

  const assetSegments = assetPath.slice(5);
  const lastSegment = assetSegments.pop();
  if (!lastSegment) return null;

  const fileName = lastSegment.replace(/\.[^/.]+$/, "");
  if (!fileName) return null;

  return [...assetPath.slice(0, 5), ...assetSegments, fileName].join("/");
};

const rollbackTransaction = async (transaction: Transaction): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "No se pudo revertir la operación de la galería de barbería:",
      rollbackError,
    );
  }
};
