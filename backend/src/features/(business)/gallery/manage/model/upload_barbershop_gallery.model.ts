import type { Transaction } from "sequelize";
import {
  Admin,
  Barbershop,
  BarbershopGallery,
} from "../../../../../global/db/model";
import type { GalleryMediaType } from "../../../../../global/lib/multer/gallery-upload";

export const findAdminIdByUserUuid = async (
  userUuid: string,
  transaction?: Transaction,
): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
    ...(transaction ? { transaction } : {}),
  });

  return admin ? (admin.getDataValue("admin_id") as number) : null;
};

export const findOwnedBarbershop = async (
  barbershopId: number,
  adminId: number,
  transaction?: Transaction,
  lock = false,
): Promise<boolean> => {
  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: ["barbershop_id"],
    ...(transaction ? { transaction } : {}),
    ...(lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });

  return Boolean(barbershop);
};

export const findBarbershopGalleryItem = async (
  barbershopId: number,
  galleryId: number,
  transaction?: Transaction,
  lock = false,
) =>
  BarbershopGallery.findOne({
    where: {
      gallery_id: galleryId,
      gallery_barbershop: barbershopId,
    },
    ...(transaction ? { transaction } : {}),
    ...(lock && transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });

export const insertBarbershopGalleryItem = async (
  barbershopId: number,
  url: string,
  mediaType: GalleryMediaType,
  transaction: Transaction,
) =>
  BarbershopGallery.create(
    {
      gallery_barbershop: barbershopId,
      gallery_url: url,
      gallery_media_type: mediaType,
    },
    { transaction },
  );
