import { Transaction } from "sequelize";
import { db_pool } from "../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../global/helpers";
import { deleteBarbershopCloudinaryAssets } from "../../../../../global/lib/cloudinary/barbershop-assets";
import {
  countActiveEmployees,
  countActiveServices,
  findAdminIdByUserUuid,
  findOwnedBarbershopForUpdate,
} from "../model/delete_barbershop.model";

export const deleteBarbershop = async (
  userUuid: string,
  barbershopId: number,
): Promise<void> => {
  const transaction = await db_pool.transaction();

  try {
    const adminId = await findAdminIdByUserUuid(userUuid, transaction);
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

    if ((await countActiveEmployees(barbershopId, transaction)) > 0) {
      return throwErrorHelper(
        "ERROR.BARBERSHOP.EMPLOYEES_MUST_BE_UNLINKED",
        409,
      );
    }

    if ((await countActiveServices(barbershopId, transaction)) > 0) {
      return throwErrorHelper(
        "ERROR.BARBERSHOP.SERVICES_MUST_BE_DELETED",
        409,
      );
    }

    try {
      await deleteBarbershopCloudinaryAssets(
        barbershopId,
      );
    } catch (error) {
      console.error(
        `No se pudieron eliminar todos los assets Cloudinary de la barbería ${barbershopId}:`,
        error,
      );
      return throwErrorHelper(
        "ERROR.BARBERSHOP.CLOUDINARY_CLEANUP_FAILED",
        502,
      );
    }

    await barbershop.destroy({ transaction });
    await transaction.commit();
  } catch (error) {
    await rollbackTransaction(transaction);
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
      "No se pudo revertir la eliminación definitiva de la barbería:",
      rollbackError,
    );
  }
};
