"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppOrigin = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole[UserRole["BusinessAdmin"] = 1] = "BusinessAdmin";
    UserRole[UserRole["Employee"] = 2] = "Employee";
    UserRole[UserRole["client"] = 3] = "client";
    UserRole[UserRole["AppAdmin"] = 4] = "AppAdmin";
})(UserRole || (exports.UserRole = UserRole = {}));
var AppOrigin;
(function (AppOrigin) {
    AppOrigin["ADMIN"] = "x-admin-web";
    AppOrigin["CLIENT"] = "x-client-app";
    AppOrigin["BUSINESS"] = "x-business-app";
})(AppOrigin || (exports.AppOrigin = AppOrigin = {}));
