import jwt from "jsonwebtoken";
import { Barber } from "../models/barber.model.js";
import { Customer } from "../models/customer.model.js";
import { Owner } from "../models/owner.model.js";
import {
    getAccessTokenSecret,
    getAuthCookieNames,
    sanitizeUser,
} from "../utils/auth.utils.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const modelMap = {
    customer: Customer,
    owner: Owner,
    barber: Barber,
};

const verifyJWT = (accountType) => {
    return asyncHandler(async (req, res, next) => {
        const { accessCookieName } = getAuthCookieNames(accountType);
        const bearerToken = req.header("Authorization")?.replace("Bearer ", "").trim();
        const token = req.cookies?.[accessCookieName] || bearerToken;

        if (!token) {
            throw new ApiError(401, "Unauthorized request");
        }

        let decodedToken;

        try {
            decodedToken = jwt.verify(token, getAccessTokenSecret());
        } catch {
            throw new ApiError(401, "Invalid or expired access token");
        }

        if (decodedToken.role !== accountType) {
            throw new ApiError(403, "Token does not belong to this account type");
        }

        const Model = modelMap[accountType];
        const user = await Model.findById(decodedToken?._id);

        if (!user) {
            throw new ApiError(401, "Invalid access token");
        }

        req.user = sanitizeUser(user);
        req.accountType = accountType;

        next();
    });
};

export const verifyCustomerJWT = verifyJWT("customer");
export const verifyOwnerJWT = verifyJWT("owner");
export const verifyBarberJWT = verifyJWT("barber");
export { verifyJWT };
