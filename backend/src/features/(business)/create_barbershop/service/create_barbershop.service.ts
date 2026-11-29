import { v2 as cloudinary } from "cloudinary";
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
import {
  CreateBarbershopDTO,
  CreatedBarbershop,
} from "../types/create_barbershop.types";

const CODE_GENERATION_ATTEMPTS = 5;

export const createBarbershopService = async (
  adminUserUuid: string,
  data: CreateBarbershopDTO,
  profileUrl: string | null,
  coverUrl: string | null,
): Promise<CreatedBarbershop> => {
  const adminId = await findAdminIdByUserUuid(adminUserUuid);
  if (adminId === null) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  for (let attempt = 1; attempt <= CODE_GENERATION_ATTEMPTS; attempt++) {
    const transaction = await db_pool.transaction();
    try {
      await assertSubscriptionFeature({ adminId }, "barbershops", {
        transaction,
      });
      const barbershopData: BarbershopAttributes = {
        barbershop_admin: adminId,
        barbershop_name: data.barbershop_name,
        barbershop_phone: data.barbershop_phone,
        barbershop_code: generateBarbershopPublicCode(),
        barbershop_private_code: generateBarbershopPrivateCode(0),
        barbershop_address: data.barbershop_address,
        barbershop_description: data.barbershop_description ?? null,
        barbershop_profile_url: profileUrl,
        barbershop_cover_url: coverUrl,
        barbershop_is_active: false,
      };

      const barbershop = await insertBarbershop(barbershopData, transaction);
      const barbershopId = barbershop.getDataValue("barbershop_id") as number;
      const privateCode = generateBarbershopPrivateCode(barbershopId);
      await barbershop.update(
        { barbershop_private_code: privateCode },
        { transaction },
      );
      await transaction.commit();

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

  return throwErrorHelper("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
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
    if (!file.filename) continue;
    try {
      const result = await cloudinary.uploader.destroy(file.filename, {
        resource_type: "image",
        invalidate: true,
      });
      if (result.result !== "ok" && result.result !== "not found") {
        console.error(
          `No se pudo limpiar imagen de barberia ${file.filename}: ${result.result}`,
        );
      }
    } catch (error) {
      console.error(
        `Error al limpiar imagen de barberia ${file.filename}:`,
        error,
      );
    }
  }
};