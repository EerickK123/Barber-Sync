"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.throwErrorHelper = void 0;
const throwErrorHelper = (message, status) => {
    const error = new Error(message);
    error.status = status;
    throw error;
};
exports.throwErrorHelper = throwErrorHelper;
