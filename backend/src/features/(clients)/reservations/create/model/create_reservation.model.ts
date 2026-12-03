import { Op, Transaction } from "sequelize";
import dayjs from "../../../../../global/lib/dayjs";
import {
  Reservation,
  Schedule,
  ServiceByBarbershop,
  Employee,
  Barbershop,
  ServiceByEmployee,
} from "../../../../../global/db/model";

export const getValidationData = async (
  barbershopId: number,
  employeeUuid: string,
  serviceByBarbershopId: number,
  dayOfWeek: number,
  date: string,
  transaction?: Transaction,
) => {
  // Calculamos el inicio y fin del día en la zona horaria local (Bogotá) y los convertimos a UTC
  const startUtc = dayjs.tz(`${date} 00:00:00`).utc().format();
  const endUtc = dayjs.tz(`${date} 23:59:59`).utc().format();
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

  const [existingReservations, barbershopSchedule, targetService, barbershop] =
    await Promise.all([
      Reservation.findAll({
        attributes: [
          "reservation_employee",
          "reservation_start_slot",
          "reservation_occupied_slots",
        ],
        where: {
          reservation_barbershop: barbershopId,
          reservation_employee:
            (employee as { employee_id?: number } | null)?.employee_id ?? 0,
          reservation_datetime: {
            [Op.between]: [startUtc, endUtc],
          },
          reservation_status: {
            [Op.in]: [1, 2],
          },
        },
        ...(transaction
          ? { transaction, lock: transaction.LOCK.UPDATE }
          : {}),
      }),

      Schedule.findOne({
        attributes: ["schedule_open_time", "schedule_close_time"],
        where: {
          schedule_barbershop: barbershopId,
          schedule_day_of_week: dayOfWeek,
        },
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

      Barbershop.findByPk(
        barbershopId,
        {
          attributes: [
            "barbershop_id",
            "barbershop_admin",
            "barbershop_is_active",
          ],
          ...(transaction
            ? { transaction, lock: transaction.LOCK.SHARE }
            : {}),
        },
      ),
    ]);

  return [
    existingReservations,
    barbershopSchedule,
    targetService,
    employee,
    barbershop,
  ] as const;
};

export const validateEmployeeService = async (
  employeeId: number,
  serviceId: number,
  transaction?: Transaction,
) => {
  return await ServiceByEmployee.findOne({
    attributes: ["sxe_id"],
    where: {
      sxe_employee: employeeId,
      sxe_service: serviceId,
    },
    ...(transaction ? { transaction } : {}),
  });
};

export const createReservation = async (
  data: any,
  transaction: Transaction,
): Promise<boolean> => {
  const newReservation = await Reservation.create(
    {
      reservation_client: data.reservation_client,
      reservation_employee: data.reservation_employee,
      reservation_service: data.reservation_service,
      reservation_barbershop: data.reservation_barbershop,
      reservation_datetime: data.reservation_datetime,
      reservation_start_slot: data.reservation_start_slot,
      reservation_occupied_slots: data.reservation_occupied_slots,
      reservation_status: 1,
    },
    {
      transaction,
    },
  );

  return !!newReservation;
};