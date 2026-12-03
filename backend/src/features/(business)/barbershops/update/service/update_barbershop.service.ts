import { Transaction } from "sequelize";
import { db_pool } from "../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../global/helpers";
import {
  deleteBarbershopProfileImage,
  getBarbershopProfileImagePublicId,
  uploadBarbershopProfileImage,
} from "../../../../../global/lib/cloudinary/barbershop-profile-image";
import {
  findAdminIdByUserUuid,
  findOwnedBarbershopForUpdate,
} from "../model/update_barbershop.model";
import type { BarbershopAttributes } from "../../../../../global/db/model/tables/barbershop/types/barbershop.types";
import {
  UpdateBarbershopData,
  UpdateBarbershopResult,
} from "../types/update_barbershop.types";

type UpdateBarbershopPayload = Partial<
  Pick<
    BarbershopAttributes,
    | "barbershop_name"
    | "barbershop_phone"
    | "barbershop_address"
    | "barbershop_description"
    | "barbershop_profile_url"
    | "barbershop_cover_url"
  >
>;

export const updateBarbershop = async (
  adminUuid: string,
  barbershopId: number,
  data: UpdateBarbershopData,
  profileFile: Express.Multer.File | null,
  coverFile: Express.Multer.File | null,
): Promise<UpdateBarbershopResult> => {
  const transaction = await db_pool.transaction();
  const uploadedPublicIds: string[] = [];
  let transactionCommitted = false;

  try {
    const adminId = await findAdminIdByUserUuid(adminUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const barbershop = await findOwnedBarbershopForUpdate(
      barbershopId,
      adminId,
      transaction,
    );
    if (!barbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const currentName = barbershop.getDataValue("barbershop_name") as string;
    const updatedName = data.barbershop_name ?? currentName;
    const oldImageUrls: Array<{
      type: "profile" | "cover";
      url: string | null;
    }> = [];
    const updateData: UpdateBarbershopPayload = {};

    if (data.barbershop_name !== undefined) {
      updateData.barbershop_name = data.barbershop_name;
    }
    if (data.barbershop_phone !== undefined) {
      updateData.barbershop_phone = data.barbershop_phone;
    }
    if (data.barbershop_address !== undefined) {
      updateData.barbershop_address = data.barbershop_address;
    }
    if (data.barbershop_description !== undefined) {
      updateData.barbershop_description = data.barbershop_description;
    }

    if (profileFile) {
      const asset = await uploadBarbershopProfileImage(
        profileFile.path,
        barbershopId,
        updatedName,
        "profile_picture",
      );
      uploadedPublicIds.push(asset.public_id);
      updateData.barbershop_profile_url = asset.secure_url;
      oldImageUrls.push({
        type: "profile",
        url: barbershop.getDataValue("barbershop_profile_url") as
          | string
          | null,
      });
    }

    if (coverFile) {
      const asset = await uploadBarbershopProfileImage(
        coverFile.path,
        barbershopId,
        updatedName,
        "cover",
      );
      uploadedPublicIds.push(asset.public_id);
      updateData.barbershop_cover_url = asset.secure_url;
      oldImageUrls.push({
        type: "cover",
        url: barbershop.getDataValue("barbershop_cover_url") as
          | string
          | null,
      });
    }

    await barbershop.update(updateData, { transaction });
    await transaction.commit();
    transactionCommitted = true;

    const cleanupPending: UpdateBarbershopResult["cleanupPending"] = [];
    for (const oldImage of oldImageUrls) {
      const publicId = getBarbershopProfileImagePublicId(oldImage.url);
      if (!publicId) continue;

      try {
        await deleteBarbershopProfileImage(publicId);
      } catch (error) {
        console.error(
          `No se pudo eliminar la imagen anterior de ${oldImage.type} de la barbería ${barbershopId}:`,
          error,
        );
        cleanupPending.push(oldImage.type);
      }
    }

    return {
      barbershop: {
        id: barbershop.getDataValue("barbershop_id") as number,
        name: barbershop.getDataValue("barbershop_name") as string,
        phone: barbershop.getDataValue("barbershop_phone") as string,
        address: barbershop.getDataValue("barbershop_address") as string,
        description: barbershop.getDataValue("barbershop_description") as
          | string
          | null,
        profileUrl: barbershop.getDataValue("barbershop_profile_url") as
          | string
          | null,
        coverUrl: barbershop.getDataValue("barbershop_cover_url") as
          | string
          | null,
      },
      cleanupPending,
    };
  } catch (error) {
    if (!transactionCommitted) {
      await rollbackTransaction(transaction);
      await cleanupUploadedImages(uploadedPublicIds);
    }
    throw error;
  }
};

const rollbackTransaction = async (
  transaction: Transaction,
): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "No se pudo revertir la edición de la barbería:",
      rollbackError,
    );
  }
};

const cleanupUploadedImages = async (
  publicIds: string[],
): Promise<void> => {
  for (const publicId of publicIds) {
    try {
      await deleteBarbershopProfileImage(publicId);
    } catch (error) {
      console.error(
        `No se pudo limpiar la imagen nueva de la barbería ${publicId}:`,
        error,
      );
    }
  }
};
