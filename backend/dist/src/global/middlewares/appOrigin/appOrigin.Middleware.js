"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appOriginMiddleware = void 0;
const helpers_1 = require("../../helpers");
const appOriginMiddleware = (allowedOrigins) => (req, res, next) => {
    const requestOrigin = req.headers["x-app-origin"];
    const origins = Array.isArray(allowedOrigins)
        ? allowedOrigins
        : [allowedOrigins];
    if (!isOriginAllowed(requestOrigin, origins)) {
        return res
            .status(403)
            .json((0, helpers_1.createResponseHelper)(false, {}, "ERROR.ORIGIN.FORBIDDEN"));
    }
    req.appContext = requestOrigin;
    next();
};
exports.appOriginMiddleware = appOriginMiddleware;
const isOriginAllowed = (requestOrigin, origins) => Boolean(requestOrigin) && origins.includes(requestOrigin);
