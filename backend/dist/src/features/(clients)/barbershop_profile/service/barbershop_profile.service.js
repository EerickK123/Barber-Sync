"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllBarbershopInfoService = void 0;
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const helpers_1 = require("../../../../global/helpers");
const barbershop_profile_model_1 = require("../model/barbershop_profile.model");
const getCalendarStartDate = () => {
    const today = dayjs_1.default.tz().startOf("day");
    return today.subtract((today.day() + 6) % 7, "day");
};
const getAllBarbershopInfoService = (barbershop_code, userUuid) => __awaiter(void 0, void 0, void 0, function* () {
    const startDateObj = getCalendarStartDate();
    const dateStart = startDateObj.format("YYYY-MM-DD");
    const dateEnd = startDateObj.add(20, "day").format("YYYY-MM-DD");
    const data = yield (0, barbershop_profile_model_1.getFullBarbershopDataByCode)(barbershop_code, dateStart, dateEnd);
    if (!data) {
        (0, helpers_1.throwErrorHelper)("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }
    const barbershopData = data;
    const schedulesMap = buildSchedulesMap(barbershopData.Schedules);
    const calendar = buildCalendar(startDateObj, schedulesMap);
    attachReservationsToCalendar(calendar, barbershopData.Employees, userUuid);
    return {
        barbershop_info: formatBarbershopInfo(barbershopData),
        calendar: Object.values(calendar),
        services: formatServices(barbershopData.BarbershopServices),
        employees: formatEmployees(barbershopData.Employees),
    };
});
exports.getAllBarbershopInfoService = getAllBarbershopInfoService;
const formatBarbershopInfo = (data) => ({
    id: data.barbershop_id,
    name: data.barbershop_name,
    phone: data.barbershop_phone,
    address: data.barbershop_address,
    code: data.barbershop_code,
    description: data.barbershop_description,
    tier: data.barbershop_tier,
    cover: data.barbershop_cover_url,
    avatar: data.barbershop_profile_url,
    gallery: mapGalleryUrls(data.Gallery),
});
const mapGalleryUrls = (gallery = []) => gallery.map((item) => item.gallery_url);
const calculateSlots = (open, close) => (0, dayjs_1.default)(close, "HH:mm").diff((0, dayjs_1.default)(open, "HH:mm"), "minute") / 5;
const buildSchedulesMap = (schedules = []) => Object.fromEntries(schedules.map((schedule) => {
    const open = normalizeTime(schedule.schedule_open_time);
    const close = normalizeTime(schedule.schedule_close_time);
    return [
        schedule.schedule_day_of_week,
        {
            open,
            close,
            total_slots: calculateSlots(open, close),
        },
    ];
}));
const normalizeTime = (value) => value.slice(0, 5);
const buildCalendar = (startDate, schedulesMap) => {
    var _a, _b, _c;
    // Corregido: Obtenemos el "hoy" real de Bogotá de forma segura
    const today = dayjs_1.default.tz().startOf("day");
    const calendar = {};
    for (let i = 0; i < 21; i++) {
        const currentDate = startDate.add(i, "day");
        const dayNumber = currentDate.day();
        const schedule = schedulesMap[dayNumber];
        const dateKey = currentDate.format("YYYY-MM-DD");
        calendar[dateKey] = {
            date: dateKey,
            day_name: currentDate.format("dddd"),
            day_number: dayNumber,
            working_day: !!schedule,
            open: (_a = schedule === null || schedule === void 0 ? void 0 : schedule.open) !== null && _a !== void 0 ? _a : null,
            close: (_b = schedule === null || schedule === void 0 ? void 0 : schedule.close) !== null && _b !== void 0 ? _b : null,
            total_slots: (_c = schedule === null || schedule === void 0 ? void 0 : schedule.total_slots) !== null && _c !== void 0 ? _c : 0,
            is_past: currentDate.isBefore(today),
            reservations: [],
        };
    }
    return calendar;
};
const attachReservationsToCalendar = (calendar, employees = [], clientUuid) => {
    var _a, _b, _c, _d, _e, _f, _g;
    for (const employee of employees) {
        for (const reservation of employee.Reservations) {
            const dateKey = dayjs_1.default.utc(reservation.reservation_datetime).tz().format("YYYY-MM-DD");
            const calendarDay = calendar[dateKey];
            if (!calendarDay)
                continue;
            const isMine = ((_a = reservation.Client) === null || _a === void 0 ? void 0 : _a.uuid) === clientUuid;
            const reservationData = {
                employee_uuid: (_b = employee.User) === null || _b === void 0 ? void 0 : _b.uuid,
                start_slot: reservation.reservation_start_slot,
                occupied_slots: reservation.reservation_occupied_slots,
                status: (_c = reservation.Status) === null || _c === void 0 ? void 0 : _c.status,
                mine: isMine,
            };
            if (isMine) {
                reservationData.service_info = {
                    id: (_d = reservation.ServiceDetails) === null || _d === void 0 ? void 0 : _d.sxb_id,
                    name: (_e = reservation.ServiceDetails) === null || _e === void 0 ? void 0 : _e.sxb_service_name,
                    duration: (_f = reservation.ServiceDetails) === null || _f === void 0 ? void 0 : _f.sxb_service_duration,
                    price: Number((_g = reservation.ServiceDetails) === null || _g === void 0 ? void 0 : _g.sxb_price),
                };
            }
            calendarDay.reservations.push(reservationData);
        }
    }
};
const formatServices = (services = []) => services.map((service) => ({
    id: service.sxb_id,
    name: service.sxb_service_name,
    duration: service.sxb_service_duration,
    price: Number(service.sxb_price),
}));
const formatEmployeeSkills = (skills = []) => skills.map((skill) => {
    var _a, _b, _c, _d;
    return ({
        skill_id: (_a = skill.ServiceDetails) === null || _a === void 0 ? void 0 : _a.sxb_id,
        skill_name: (_b = skill.ServiceDetails) === null || _b === void 0 ? void 0 : _b.sxb_service_name,
        duration: (_c = skill.ServiceDetails) === null || _c === void 0 ? void 0 : _c.sxb_service_duration,
        price: Number((_d = skill.ServiceDetails) === null || _d === void 0 ? void 0 : _d.sxb_price),
    });
});
const formatEmployees = (employees = []) => employees.map((employee) => {
    var _a, _b, _c, _d, _e;
    return ({
        uuid: (_a = employee.User) === null || _a === void 0 ? void 0 : _a.uuid,
        name: (_b = employee.User) === null || _b === void 0 ? void 0 : _b.user_name,
        lastName: (_c = employee.User) === null || _c === void 0 ? void 0 : _c.user_lastname,
        avatar: (_e = (_d = employee.User) === null || _d === void 0 ? void 0 : _d.user_avatar) !== null && _e !== void 0 ? _e : "",
        skills: formatEmployeeSkills(employee.EmployeeServices),
    });
});
