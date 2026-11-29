import { Transaction, UniqueConstraintError } from "sequelize";
import { db_pool } from "../../../../global/db/config/db-config";
import {
  generateBarbershopPrivateCode,
  throwErrorHelper,
} from "../../../../global/helpers";
import {
  findOwnedBarbershopForUpdate,
  updatePrivateCode,
} from "../model/rotate_barbershop_private_code.model";
import { BarbershopPrivateCode } from "../../get_barbershop_private_code/types/get_barbershop_private_code.types";

const CODE_GENERATION_ATTEMPTS = 5;

export const rotateBarbershopPrivateCodeService = async (
  adminUuid: string,
  barbershopId: number,
): Promise<BarbershopPrivateCode> => {
  const transaction = await db_pool.transaction();
  try {
    const barbershop = await findOwnedBarbershopForUpdate(
      adminUuid,
      barbershopId,
      transaction,
    );
    if (!barbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const id = barbershop.getDataValue("barbershop_id") as number;
    let privateCode: string | null = null;
    for (let attempt = 1; attempt <= CODE_GENERATION_ATTEMPTS; attempt++) {
      const candidate = generateBarbershopPrivateCode(id);
      try {
        await updatePrivateCode(id, candidate, transaction);
        privateCode = candidate;
        break;
      } catch (error) {
        if (!(error instanceof UniqueConstraintError)) throw error;
        if (attempt === CODE_GENERATION_ATTEMPTS) {
          throwErrorHelper("ERROR.BARBERSHOP.CODE_GENERATION_FAILED", 503);
        }
      }
    }

    if (!privateCode) {
      return throwErrorHelper(
        "ERROR.BARBERSHOP.CODE_GENERATION_FAILED",
        503,
      );
    }

    await transaction.commit();
    return {
      id,
      name: barbershop.getDataValue("barbershop_name") as string,
      privateCode,
    };
  } catch (error) {
    await rollbackPreservingError(transaction);
    throw error;
  }
};

const rollbackPreservingError = async (
  transaction: Transaction,
): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "No se pudo revertir la transaccion de rotacion del codigo privado:",
      rollbackError,
    );
  }
};
