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
exports.getClientReservationsService = void 0;
const dayjs_1 = __importDefault(require("../../../../global/lib/dayjs"));
const get_client_reservations_model_1 = require("../model/get_client_reservations.model");
const getClientReservationsService = (clientUuid_1, statusId_1, ...args_1) => __awaiter(void 0, [clientUuid_1, statusId_1, ...args_1], void 0, function* (clientUuid, statusId, page = 1, limit = 20) {
    const targetStatuses = statusId ? [statusId] : [1];
    const offset = (page - 1) * limit;
    const orderDirection = targetStatuses.includes(1) ? "ASC" : "DESC";
    const result = yield (0, get_client_reservations_model_1.getReservationsByClientModel)(clientUuid, targetStatuses, limit, offset, orderDirection);
    const mappedReservations = result.rows.map((res) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u;
        return ({
            id: res.reservation_id,
            datetime: dayjs_1.default.utc(res.reservation_datetime).tz().format("YYYY-MM-DD HH:mm"),
            status: {
                id: (_a = res.Status) === null || _a === void 0 ? void 0 : _a.status_id,
                name: (_b = res.Status) === null || _b === void 0 ? void 0 : _b.status,
            },
            barbershop: {
                id: (_c = res.Barbershop) === null || _c === void 0 ? void 0 : _c.barbershop_id,
                name: (_d = res.Barbershop) === null || _d === void 0 ? void 0 : _d.barbershop_name,
                address: (_e = res.Barbershop) === null || _e === void 0 ? void 0 : _e.barbershop_address,
                avatar: (_g = (_f = res.Barbershop) === null || _f === void 0 ? void 0 : _f.barbershop_profile_url) !== null && _g !== void 0 ? _g : null,
            },
            service: {
                id: (_h = res.ServiceDetails) === null || _h === void 0 ? void 0 : _h.sxb_id,
                name: (_j = res.ServiceDetails) === null || _j === void 0 ? void 0 : _j.sxb_service_name,
                price: Number((_k = res.ServiceDetails) === null || _k === void 0 ? void 0 : _k.sxb_price),
            },
            employee: {
                uuid: (_m = (_l = res.Employee) === null || _l === void 0 ? void 0 : _l.User) === null || _m === void 0 ? void 0 : _m.uuid,
                name: (_p = (_o = res.Employee) === null || _o === void 0 ? void 0 : _o.User) === null || _p === void 0 ? void 0 : _p.user_name,
                lastName: (_r = (_q = res.Employee) === null || _q === void 0 ? void 0 : _q.User) === null || _r === void 0 ? void 0 : _r.user_lastname,
                avatar: (_u = (_t = (_s = res.Employee) === null || _s === void 0 ? void 0 : _s.User) === null || _t === void 0 ? void 0 : _t.user_avatar) !== null && _u !== void 0 ? _u : null,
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
exports.getClientReservationsService = getClientReservationsService;
