import { v2 as cloudinary } from "cloudinary";
import type { UploadApiOptions, UploadApiResponse } from "cloudinary";
import { unlink } from "fs/promises";
import { db_pool } from "../../../../global/db/config/db-config";
import {
  generateBarbershopPrivateCode,
  generateBarbershopPublicCode,
  throwErrorHelper,
} from "../../../../global/helpers";
import { BarbershopAttributes } from "../../../../global/db/model/tables/barbershop/types/barbershop.types";
import {
  findAdminIdByUserUuid,
  insertBarbershop,
} from "../model/create_barbershop.model";
import { assertSubscriptionFeature } from "../../../../global/helpers/subscription/subscription.helper";
import { getBarbershopProfileFolder } from "../../../../global/lib/cloudinary/cloudinary-folders";
import {
  CreateBarbershopDTO,
  CreatedBarbershop,
} from "../types/create_barbershop.types";

const CODE_GENERATION_ATTEMPTS = 5;

export const createBarbershopService = async (
  adminUserUuid: string,
  data: CreateBarbershopDTO,
  profileFile: Express.Multer.File | null,
  coverFile: Express.Multer.File | null,
): Promise<CreatedBarbershop> => {
  const adminId = await findAdminIdByUserUuid(adminUserUuid);
  if (adminId === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  let createdBarbershop: Awaited<ReturnType<typeof insertBarbershop>> | null =
    null;
  let barbershopData: BarbershopAttributes | null = null;
  let privateCode = "";

  for (let attempt = 1; attempt <= CODE_GENERATION_ATTEMPTS; attempt++) {
    const transaction = await db_pool.transaction();
    try {
      await assertSubscriptionFeature({ adminId }, "barbershops", {
        transaction,
      });
      const currentBarbershopData: BarbershopAttributes = {
        barbershop_admin: adminId,
        barbershop_name: data.barbershop_name,
        barbershop_phone: data.barbershop_phone,
        barbershop_code: generateBarbershopPublicCode(),
        barbershop_private_code: generateBarbershopPrivateCode(0),
        barbershop_address: data.barbershop_address,
        barbershop_description: data.barbershop_description ?? null,
        barbershop_profile_url: null,
        barbershop_cover_url: null,
        barbershop_is_active: false,
      };

      const barbershop = await insertBarbershop(
        currentBarbershopData,
        transaction,
      );
      const barbershopId = barbershop.getDataValue("barbershop_id") as number;
      privateCode = generateBarbershopPrivateCode(barbershopId);
      await barbershop.update(
        { barbershop_private_code: privateCode },
        { transaction },
      );

      await transaction.commit();
      createdBarbershop = barbershop;
      barbershopData = currentBarbershopData;
      break;
    } catch (error) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          "No se pudo revertir la creación de la barbería:",
          rollbackError,
        );
      }
      if (!isUniqueConstraintError(error)) throw error;
      if (attempt === CODE_GENERATION_ATTEMPTS) {
        return throwErrorHelper("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
      }
    }
  }

  if (!createdBarbershop || !barbershopData) {
    return throwErrorHelper("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
  }

  const barbershopId = createdBarbershop.getDataValue(
    "barbershop_id",
  ) as number;
  const uploadedPublicIds: string[] = [];

  try {
    const profileAsset = profileFile
      ? await uploadBarbershopImage(
          profileFile.path,
          getBarbershopProfileFolder(
            barbershopId,
            barbershopData.barbershop_name,
            "profile_picture",
          ),
          600,
          600,
        )
      : null;
    if (profileAsset) uploadedPublicIds.push(profileAsset.public_id);

    const coverAsset = coverFile
      ? await uploadBarbershopImage(
          coverFile.path,
          getBarbershopProfileFolder(
            barbershopId,
            barbershopData.barbershop_name,
            "cover",
          ),
          1600,
          600,
        )
      : null;
    if (coverAsset) uploadedPublicIds.push(coverAsset.public_id);

    const profileUrl = profileAsset?.secure_url ?? null;
    const coverUrl = coverAsset?.secure_url ?? null;
    await createdBarbershop.update({
      barbershop_profile_url: profileUrl,
      barbershop_cover_url: coverUrl,
    });

    return {
      id: barbershopId,
      name: barbershopData.barbershop_name,
      phone: barbershopData.barbershop_phone,
      code: barbershopData.barbershop_code,
      privateCode,
      address: barbershopData.barbershop_address,
      description: barbershopData.barbershop_description ?? null,
      profileUrl,
      coverUrl,
    };
  } catch (error) {
    await cleanupBarbershopCloudinaryAssets(uploadedPublicIds);
    try {
      await createdBarbershop.destroy();
    } catch (cleanupError) {
      console.error(
        `No se pudo eliminar la barberia incompleta ${barbershopId}:`,
        cleanupError,
      );
    }
    throw error;
  }
};

const isUniqueConstraintError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "name" in error &&
  error.name === "SequelizeUniqueConstraintError";

export const cleanupBarbershopUploads = async (
  files: Express.Multer.File[],
): Promise<void> => {
  for (const file of files) {
    if (!file.path) continue;
    try {
      await unlink(file.path);
    } catch (error) {
      if (isMissingTemporaryFileError(error)) continue;
      console.error(
        `No se pudo eliminar el archivo temporal de barberia ${file.path}:`,
        error,
      );
    }
  }
};

const uploadBarbershopImage = async (
  filePath: string,
  folder: string,
  width: number,
  height: number,
): Promise<UploadApiResponse> => {
  const options: UploadApiOptions = {
    folder,
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      { quality: "auto", fetch_format: "auto" },
      { width, height, crop: "fill", gravity: "auto" },
    ],
    use_filename: false,
    unique_filename: true,
  };

  return cloudinary.uploader.upload(filePath, options);
};

const cleanupBarbershopCloudinaryAssets = async (
  publicIds: string[],
): Promise<void> => {
  for (const publicId of publicIds) {
    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      });
      if (result.result !== "ok" && result.result !== "not found") {
        console.error(
          `No se pudo limpiar imagen de barberia ${publicId}: ${result.result}`,
        );
      }
    } catch (error) {
      console.error(
        `Error al limpiar imagen de barberia ${publicId}:`,
        error,
      );
    }
  }
};

const isMissingTemporaryFileError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "ENOENT";