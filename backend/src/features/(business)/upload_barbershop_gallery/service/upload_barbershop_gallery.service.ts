import type { Transaction } from "sequelize";
import { db_pool } from "../../../../global/db/config/db-config";
import { assertSubscriptionFeature } from "../../../../global/helpers/subscription/subscription.helper";
import { throwErrorHelper } from "../../../../global/helpers/error/error.helper";
import type { GalleryMediaType } from "../../../../global/lib/multer/gallery-upload";
import {
  findAdminIdByUserUuid,
  findOwnedBarbershop,
  insertBarbershopGalleryItem,
} from "../model/upload_barbershop_gallery.model";
import type {
  GalleryUploadFile,
  GalleryUploadResult,
} from "../types/upload_barbershop_gallery.types";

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

const rollbackTransaction = async (transaction: Transaction): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "No se pudo revertir la carga de la galería de barbería:",
      rollbackError,
    );
  }
};
