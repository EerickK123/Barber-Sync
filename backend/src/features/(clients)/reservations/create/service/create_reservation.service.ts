import Dayjs from "../../../../../global/lib/dayjs";
import { db_pool } from "../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../global/helpers";
import { assertBarbershopReservable } from "../../../../../global/helpers/subscription/subscription.helper";
import { UniqueConstraintError } from "sequelize";
import {
  getValidationData,
  validateEmployeeService,
  createReservation,
} from "../model/create_reservation.model";
import { ICreateReservationData } from "../types/create_reservation.types";

const APP_TIMEZONE = "America/Bogota";
const DATETIME_FORMAT = "YYYY-MM-DD HH:mm";

export const createReservationService = async (
  data: ICreateReservationData,
  clientUuid: string,
) => {
  const transaction = await db_pool.transaction();
  try {
    const reservationDate = parseReservationDate(data.reservation_datetime);
    validateReservationInput(reservationDate);

    const { date, dayOfWeek } = getReservationWindow(reservationDate);
    const validationData = await getValidationData(
      data.reservation_barbershop,
      data.reservation_employee,
      data.reservation_service,
      dayOfWeek,
      date,
      transaction,
    );

    const {
      employee,
      targetService,
      barbershop,
      barbershopSchedule,
      existingReservations,
    } = extractValidationResults(validationData);

    if (!barbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    await assertBarbershopReservable(
      Number(barbershop.getDataValue("barbershop_admin")),
      Boolean(barbershop.getDataValue("barbershop_is_active")),
      transaction,
    );

    validateDatabaseEntities({
      existingReservations,
      employee,
      targetService,
      barbershop,
      barbershopSchedule,
    });

    const employeeId = getEmployeeId(employee);
    const employeeService = await validateEmployeeService(
      employeeId,
      data.reservation_service,
      transaction,
    );

    if (!employeeService) {
      throwErrorHelper("ERROR.EMPLOYEE.SERVICE_NOT_AVAILABLE", 400);
    }

    const reservationMetrics = buildReservationMetrics(
      reservationDate,
      barbershopSchedule,
      targetService,
    );

    validateSlotBounds(
      reservationMetrics.startSlot,
      reservationMetrics.endSlot,
      reservationMetrics.totalJourneySlots,
    );

    const employeeReservations = filterEmployeeReservations(
      existingReservations,
      employeeId,
    );

    if (
      checkOverlapConflict(
        employeeReservations,
        reservationMetrics.startSlot,
        reservationMetrics.endSlot,
      )
    ) {
      throwErrorHelper("ERROR.RESERVATION.TIME_SLOT_OVERLAP", 409);
    }

    const created = await createReservation(
      {
        reservation_client: clientUuid,
        reservation_employee: employeeId,
        reservation_service: data.reservation_service,
        reservation_barbershop: data.reservation_barbershop,
        // ISO con "Z" conserva el instante UTC al guardarlo en la BD.
        reservation_datetime: reservationDate.toISOString(),
        reservation_start_slot: reservationMetrics.startSlot,
        reservation_occupied_slots: reservationMetrics.occupiedSlots,
      },
      transaction,
    );

    await transaction.commit();
    return created;
  } catch (error) {
    await rollbackPreservingError(transaction);
    if (isEmployeeSlotConstraintError(error)) {
      throwErrorHelper("ERROR.RESERVATION.TIME_SLOT_OVERLAP", 409);
    }
    throw error;
  }
};

// El cliente envía la hora de pared de Bogotá ("YYYY-MM-DD HH:mm").
// 1) Parseo estricto: rechaza fechas imposibles (2026-02-31, 25:61) en vez de "corregirlas".
// 2) Conversión a Bogotá con 3 argumentos: con 2 argumentos dayjs 1.11 toma el formato como zona y lanza error.
const parseReservationDate = (reservation_datetime: string) =>
  Dayjs.utc(reservation_datetime, DATETIME_FORMAT, true).isValid()
    ? Dayjs.tz(reservation_datetime, DATETIME_FORMAT, APP_TIMEZONE)
    : Dayjs(NaN);

const getReservationWindow = (reservationDate: ReturnType<typeof Dayjs>) => ({
  date: reservationDate.format("YYYY-MM-DD"),
  dayOfWeek: reservationDate.day(),
});

const validateReservationInput = (
  reservationDate: ReturnType<typeof Dayjs>,
): void => {
  if (!reservationDate.isValid()) {
    throwErrorHelper("ERROR.RESERVATION.INVALID_DATE", 400);
  }
  // isBefore compara instantes, así que la zona de "now" no afecta el resultado.
  const now = Dayjs.utc();
  if (reservationDate.isBefore(now)) {
    throwErrorHelper("ERROR.RESERVATION.INVALID_PAST_DATE", 400);
  }
  if (
    reservationDate.minute() % 5 !== 0 ||
    reservationDate.second() !== 0 ||
    reservationDate.millisecond() !== 0
  ) {
    throwErrorHelper("ERROR.RESERVATION.INVALID_SLOT_INTERVAL", 400);
  }
};

const extractValidationResults = (
  validationData: Awaited<ReturnType<typeof getValidationData>>,
) => {
  const [
    existingReservations,
    barbershopSchedule,
    targetService,
    employee,
    barbershop,
  ] = validationData;

  return {
    existingReservations,
    barbershopSchedule,
    targetService,
    employee,
    barbershop,
  };
};

const getEmployeeId = (
  employee: ReturnType<typeof extractValidationResults>["employee"],
): number => (employee as { employee_id?: number } | null)?.employee_id ?? 0;

const validateDatabaseEntities = ({
  employee,
  targetService,
  barbershop,
  barbershopSchedule,
}: ReturnType<typeof extractValidationResults>): void => {
  if (!barbershop) {
    throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }
  if (!employee) {
    throwErrorHelper("ERROR.EMPLOYEE.NOT_FOUND", 404);
  }
  if (!targetService) {
    throwErrorHelper("ERROR.SERVICE.NOT_FOUND", 404);
  }
  if (!barbershopSchedule) {
    throwErrorHelper("ERROR.BARBERSHOP.CLOSED_DAY", 400);
  }
};

const buildReservationMetrics = (
  reservationDate: ReturnType<typeof Dayjs>,
  barbershopSchedule: ReturnType<
    typeof extractValidationResults
  >["barbershopSchedule"],
  targetService: ReturnType<typeof extractValidationResults>["targetService"],
) => {
  const openTime =
    (barbershopSchedule?.getDataValue("schedule_open_time") as
      | string
      | undefined) ?? "";
  const closeTime =
    (barbershopSchedule?.getDataValue("schedule_close_time") as
      | string
      | undefined) ?? "";
  const serviceDuration =
    (targetService?.getDataValue("sxb_service_duration") as
      | string
      | undefined) ?? "00:00";

  const totalJourneySlots = calculateJourneySlots(openTime, closeTime);
  const occupiedSlots = calculateServiceSlots(serviceDuration);
  const startSlot = calculateStartSlot(reservationDate, openTime);

  return {
    totalJourneySlots,
    occupiedSlots,
    startSlot,
    endSlot: startSlot + occupiedSlots,
  };
};

const calculateJourneySlots = (openTime: string, closeTime: string): number => {
  const open = Dayjs.utc(openTime.substring(0, 5), "HH:mm");
  const close = Dayjs.utc(closeTime.substring(0, 5), "HH:mm");
  return close.diff(open, "minute") / 5;
};

const calculateServiceSlots = (duration: string): number => {
  const [hours, minutes] = duration.split(":").map(Number);
  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes % 5 !== 0) {
    throwErrorHelper("ERROR.SERVICE.INVALID_DURATION", 500);
  }
  return totalMinutes / 5;
};

// Usa la hora de pared de Bogotá (hour/minute del objeto con zona), igual que el horario de apertura.
const calculateStartSlot = (
  reservationDate: ReturnType<typeof Dayjs>,
  openTime: string,
): number => {
  const reservationMinutes =
    reservationDate.hour() * 60 + reservationDate.minute();
  const [openHour, openMinute] = openTime
    .substring(0, 5)
    .split(":")
    .map(Number);
  const openMinutes = openHour * 60 + openMinute;

  return (reservationMinutes - openMinutes) / 5;
};

const validateSlotBounds = (
  startSlot: number,
  endSlot: number,
  totalJourneySlots: number,
): void => {
  if (startSlot < 0) {
    throwErrorHelper("ERROR.RESERVATION.BEFORE_OPENING", 400);
  }
  if (endSlot > totalJourneySlots) {
    throwErrorHelper("ERROR.RESERVATION.OUT_OF_SCHEDULE_LIMITS", 400);
  }
};

const filterEmployeeReservations = (
  reservations: any[],
  employeeId: number,
) => {
  return reservations.filter(
    (reservation) =>
      reservation.getDataValue("reservation_employee") === employeeId,
  );
};

const checkOverlapConflict = (
  reservations: any[],
  requestedStart: number,
  requestedEnd: number,
): boolean =>
  reservations.some((reservation) => {
    const existingStart = reservation.getDataValue(
      "reservation_start_slot",
    ) as number;
    const existingOccupied = reservation.getDataValue(
      "reservation_occupied_slots",
    ) as number;
    const existingEnd = existingStart + existingOccupied;

    return requestedStart < existingEnd && requestedEnd > existingStart;
  });

const isEmployeeSlotConstraintError = (error: unknown): boolean => {
  if (!(error instanceof UniqueConstraintError)) return false;
  const dbError = error as UniqueConstraintError & {
    parent?: { message?: string; constraint?: string; sqlMessage?: string };
    original?: { message?: string; constraint?: string; sqlMessage?: string };
  };
  return [
    error.message,
    dbError.parent?.message,
    dbError.parent?.constraint,
    dbError.parent?.sqlMessage,
    dbError.original?.message,
    dbError.original?.constraint,
    dbError.original?.sqlMessage,
  ].some((value) => typeof value === "string" && value.includes("uq_employee_slot"));
};

const rollbackPreservingError = async (
  transaction: Awaited<ReturnType<typeof db_pool.transaction>>,
): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error("No se pudo revertir la transaccion de reserva:", rollbackError);
  }
};