"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const clients_private_features_routes_1 = __importDefault(require("./(clients)/clients.private.features.routes"));
const employees_private_routes_1 = __importDefault(require("./(employees)/employees.private.routes"));
const middlewares_1 = require("../global/middlewares");
const global_types_1 = require("../global/types/global-types");
const register_push_token_route_1 = __importDefault(require("./(global)/register_push_token/register_push_token.route"));
const business_private_routes_1 = __importDefault(require("./(business)/business.private.routes"));
const router = (0, express_1.Router)();
router.use("/clients", (0, middlewares_1.appOriginMiddleware)(global_types_1.AppOrigin.CLIENT), (0, middlewares_1.roleRequiredMiddleware)(global_types_1.UserRole.client), clients_private_features_routes_1.default);
router.use("/employees", (0, middlewares_1.appOriginMiddleware)(global_types_1.AppOrigin.BUSINESS), (0, middlewares_1.roleRequiredMiddleware)(global_types_1.UserRole.Employee), employees_private_routes_1.default);
router.use("/business", (0, middlewares_1.appOriginMiddleware)(global_types_1.AppOrigin.BUSINESS), (0, middlewares_1.roleRequiredMiddleware)(global_types_1.UserRole.BusinessAdmin), business_private_routes_1.default);
router.use("/notifications", (0, middlewares_1.appOriginMiddleware)([global_types_1.AppOrigin.ADMIN, global_types_1.AppOrigin.BUSINESS, global_types_1.AppOrigin.CLIENT]), register_push_token_route_1.default);
/*

router.use("/appAdmin");
router.use("/business");

*/
exports.default = router;
