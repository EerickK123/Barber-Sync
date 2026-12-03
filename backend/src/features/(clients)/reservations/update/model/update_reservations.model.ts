import { Op, Transaction } from "sequelize";
import Dayjs from "../../../../../global/lib/dayjs"; // 👈 Importamos tu configuración de Dayjs
import {
  Reservation,
  Schedule,
  ServiceByBarbershop,
  Employee,
  Barbershop,
  ServiceByEmployee,
  User,
} from "../../../../../global/db/model";

export const getExistingReservationModel = async (
  reservationId: number,
  clientUuid: string,
  transaction?: Transaction,
) => {
  const where = {
    reservation_id: reservationId,
    reservation_client: clientUuid,
  };
  if (transaction) {
    const lockedReservation = await Reservation.findOne({
      attributes: ["reservation_id"],
      where,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!lockedReservation) return null;
  }

  return await Reservation.findOne({
    where,
    include: [
      {
        model: Employee,
        as: "Employee",
        include: [{ model: User, as: "User", attributes: ["uuid"] }],
      },
    ],
    ...(transaction ? { transaction } : {}),
  });
};

export const getValidationDataForUpdate = async (
  barbershopId: number,
  employeeUuid: string,
  serviceByBarbershopId: number,
  dayOfWeek: number,
  date: string,
  transaction?: Transaction,
) => {
  // Calculamos el inicio y fin absoluto del día local transformados a UTC
  const startUtc = Dayjs.tz(`${date} 00:00:00`).utc().format();
  const endUtc = Dayjs.tz(`${date} 23:59:59`).utc().format();

  const employee = await Employee.findOne({
    attributes: ["employee_id", "employee_user", "employee_barbershop"],
    where: {
      employee_user: employeeUuid,
      employee_barbershop: barbershopId,
      employee_is_active: true,
    },
    ...(transaction
      ? { transaction, lock: transaction.LOCK.UPDATE }
      : {}),
  });

  const [reservations, schedule, service, barbershop] = await Promise.all([
    Reservation.findAll({
      attributes: [
        "reservation_id",
        "reservation_employee",
        "reservation_start_slot",
        "reservation_occupied_slots",
      ],
      where: {
        reservation_barbershop: barbershopId,
        reservation_employee:
          (employee as { employee_id?: number } | null)?.employee_id ?? 0,
        reservation_datetime: { [Op.between]: [startUtc, endUtc] },
        reservation_status: { [Op.in]: [1, 2] },
      },
      ...(transaction
        ? { transaction, lock: transaction.LOCK.UPDATE }
        : {}),
    }),
    Schedule.findOne({
      attributes: ["schedule_open_time", "schedule_close_time"],
      where: { schedule_barbershop: barbershopId, schedule_day_of_week: dayOfWeek },
      ...(transaction ? { transaction } : {}),
    }),
    ServiceByBarbershop.findOne({
      attributes: ["sxb_id", "sxb_service_duration"],
      where: {
        sxb_id: serviceByBarbershopId,
        sxb_barbershop: barbershopId,
        sxb_is_active: true,
      },
      ...(transaction ? { transaction } : {}),
    }),
    Barbershop.findByPk(barbershopId, {
      attributes: [
        "barbershop_id",
        "barbershop_admin",
        "barbershop_is_active",
      ],
      ...(transaction
        ? { transaction, lock: transaction.LOCK.SHARE }
        : {}),
    }),
  ]);

  return [reservations, schedule, service, employee, barbershop] as const;
};

export const validateEmployeeServiceUpdate = async (
  employeeId: number,
  serviceId: number,
  transaction?: Transaction,
) => {
  return await ServiceByEmployee.findOne({
    attributes: ["sxe_id"],
    where: { sxe_employee: employeeId, sxe_service: serviceId },
    ...(transaction ? { transaction } : {}),
  });
};

export const updateReservationModel = async (
  reservationId: number,
  data: any,
  transaction: Transaction,
): Promise<boolean> => {
  const [affectedCount] = await Reservation.update(data, {
    where: { reservation_id: reservationId },
    transaction,
  });
  return affectedCount > 0;
};