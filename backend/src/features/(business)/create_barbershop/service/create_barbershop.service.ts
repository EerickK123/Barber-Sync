import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";
import { db_pool } from "../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../global/helpers";
import { BarbershopAttributes } from "../../../../global/db/model/tables/barbershop/types/barbershop.types";
import {
  findAdminIdByUserUuid,
  insertBarbershop,
} from "../model/create_barbershop.model";
import {
  CreateBarbershopDTO,
  CreatedBarbershop,
} from "../types/create_barbershop.types";

const CODE_GENERATION_ATTEMPTS = 5;
const PUBLIC_CODE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const PRIVATE_CODE_LETTERS = "ABDEFGHIJKLMNOPQRSTUVWXYZ";
const PRIVATE_CODE_ALPHANUMERICS = "0123456789ABDEFGHIJKLMNOPQRSTUVWXYZ";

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
      const barbershopData: BarbershopAttributes = {
        barbershop_admin: adminId,
        barbershop_name: data.barbershop_name,
        barbershop_phone: data.barbershop_phone,
        barbershop_code: generatePublicCode(),
        barbershop_private_code: generatePrivateCode(0),
        barbershop_address: data.barbershop_address,
        barbershop_description: data.barbershop_description ?? null,
        barbershop_profile_url: profileUrl,
        barbershop_cover_url: coverUrl,
      };

      const barbershop = await insertBarbershop(barbershopData, transaction);
      const barbershopId = barbershop.getDataValue("barbershop_id") as number;
      const privateCode = generatePrivateCode(barbershopId);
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
      await transaction.rollback().catch(() => undefined);
      if (!isUniqueConstraintError(error)) throw error;
      if (attempt === CODE_GENERATION_ATTEMPTS) {
        return throwErrorHelper("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
      }
    }
  }

  return throwErrorHelper("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
};

const generatePublicCode = (): string => {
  const letters = Array.from({ length: 3 }, () =>
    randomCharacter(PUBLIC_CODE_LETTERS),
  ).join("");
  const digits = crypto.randomInt(0, 1000).toString().padStart(3, "0");
  return `${letters}-${digits}`;
};

const generatePrivateCode = (barbershopId: number): string => {
  const firstLetter = randomCharacter(PRIVATE_CODE_LETTERS);
  const numberBlock = crypto.randomInt(0, 1000).toString().padStart(3, "0");
  const alphaNumericBlock = Array.from({ length: 3 }, () =>
    randomCharacter(PRIVATE_CODE_ALPHANUMERICS),
  ).join("");
  const mixedBlock = `${crypto.randomInt(0, 10)}${randomCharacter(
    PRIVATE_CODE_ALPHANUMERICS,
  )}${randomCharacter(PRIVATE_CODE_LETTERS)}`;

  return `${firstLetter}-${numberBlock}-${alphaNumericBlock}-${mixedBlock}-C${barbershopId}`;
};

const randomCharacter = (characters: string): string =>
  characters.charAt(crypto.randomInt(0, characters.length));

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