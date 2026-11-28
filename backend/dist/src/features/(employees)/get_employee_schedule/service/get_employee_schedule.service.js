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
exports.getEmployeeAgendaService = void 0;
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const get_employee_schedule_model_1 = require("../model/get_employee_schedule.model");
const helpers_1 = require("../../../../global/helpers");
const DEFAULT_STATUS_ID = 1;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const getEmployeeAgendaService = (employee_uuid, query) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    const employee = yield (0, get_employee_schedule_model_1.findEmployeeByUserUuid)(employee_uuid);
    if (!employee)
        (0, helpers_1.throwErrorHelper)("ERROR.EMPLOYEE.NOT_FOUND", 404);
    const { startDateTime, endDateTime } = resolveDateRange(query.startDate, query.endDate);
    const status_id = (_a = query.status) !== null && _a !== void 0 ? _a : DEFAULT_STATUS_ID;
    const page = (_b = query.page) !== null && _b !== void 0 ? _b : DEFAULT_PAGE;
    const limit = (_c = query.limit) !== null && _c !== void 0 ? _c : DEFAULT_LIMIT;
    const result = yield (0, get_employee_schedule_model_1.findEmployeeAgenda)({
        employee_id: employee.employee_id,
        status_id,
        startDateTime,
        endDateTime,
        page,
        limit,
    });
    const mappedReservations = result.rows.map((res) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
        return ({
            id: res.reservation_id,
            datetime: dayjs_1.default.utc(res.reservation_datetime)
                .tz()
                .format("YYYY-MM-DD HH:mm"),
            startSlot: res.reservation_start_slot,
            occupiedSlots: res.reservation_occupied_slots,
            statusId: res.reservation_status,
            client: {
                uuid: (_a = res.Client) === null || _a === void 0 ? void 0 : _a.uuid,
                name: (_b = res.Client) === null || _b === void 0 ? void 0 : _b.user_name,
                lastName: (_c = res.Client) === null || _c === void 0 ? void 0 : _c.user_lastname,
                phone: (_d = res.Client) === null || _d === void 0 ? void 0 : _d.user_phone,
                avatar: (_f = (_e = res.Client) === null || _e === void 0 ? void 0 : _e.user_avatar) !== null && _f !== void 0 ? _f : null,
            },
            service: {
                id: (_g = res.ServiceDetails) === null || _g === void 0 ? void 0 : _g.sxb_id,
                name: (_h = res.ServiceDetails) === null || _h === void 0 ? void 0 : _h.sxb_service_name,
                duration: (_j = res.ServiceDetails) === null || _j === void 0 ? void 0 : _j.sxb_service_duration,
                price: Number((_k = res.ServiceDetails) === null || _k === void 0 ? void 0 : _k.sxb_price),
            },
        });
    });
    return {
        reservations: mappedReservations,
        pagination: {
            total_items: result.count,
            total_pages: Math.ceil(result.count / limit),
            current_page: page,
            limit: limit,
        },
    };
});
exports.getEmployeeAgendaService = getEmployeeAgendaService;
const resolveDateRange = (startDate, endDate) => {
    const baseStart = startDate ? dayjs_1.default.tz(startDate) : dayjs_1.default.tz();
    const startDateTime = baseStart.startOf("day").toDate();
    const baseEndStr = endDate !== null && endDate !== void 0 ? endDate : startDate;
    const baseEnd = baseEndStr ? dayjs_1.default.tz(baseEndStr) : dayjs_1.default.tz(baseStart);
    const endDateTime = baseEnd.endOf("day").toDate();
    return { startDateTime, endDateTime };
};
