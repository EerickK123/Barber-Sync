"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roleRequiredMiddleware = void 0;
const helpers_1 = require("../../helpers");
const roleRequiredMiddleware = (roleLevelRequired) => (req, res, next) => {
    roleRequired(req, res, next, roleLevelRequired);
};
exports.roleRequiredMiddleware = roleRequiredMiddleware;
const roleRequired = (req, res, next, roleLevelRequired) => {
    try {
        const userRole = validateUser(req);
        validateRole(next, roleLevelRequired, userRole);
    }
    catch (error) {
        return res
            .status(error.status)
            .json((0, helpers_1.createResponseHelper)(false, {}, error.message));
    }
};
const validateUser = (req) => {
    const user = req.userPayload;
    if (!user) {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.MISSING_USER", 401);
    }
    return user === null || user === void 0 ? void 0 : user.user_role;
};
const validateRole = (next, roleRequired, userRole) => {
    if (userRole == roleRequired) {
        next();
    }
    else {
        (0, helpers_1.throwErrorHelper)("ERROR.AUTH.ROLE_NOT_AUTHORIZED", 403);
    }
};
