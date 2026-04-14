import jwt from "jsonwebtoken";
import { Barber } from "../models/barber.model.js";
import { Customer } from "../models/customer.model.js";
import { Owner } from "../models/owner.model.js";
import {
    getAccessTokenSecret,
    getAuthCookieNames,
    sanitizeUser,
} from "../utils/auth.utils.js";

const modelMap = {
    customer: Customer,
    owner: Owner,
    barber: Barber,
};

const verifyJWT = (accountType) => {
    return async (req, res, next) => {
        try {
            const { accessCookieName } = getAuthCookieNames(accountType);
            const bearerToken = req.header("Authorization")?.replace("Bearer ", "").trim();
            const token = req.cookies?.[accessCookieName] || bearerToken;

            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized request",
                });
            }

            const decodedToken = jwt.verify(token, getAccessTokenSecret());

            if (decodedToken.role !== accountType) {
                return res.status(403).json({
                    success: false,
                    message: "Token does not belong to this account type",
                });
            }

            const Model = modelMap[accountType];
            const user = await Model.findById(decodedToken?._id);

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid access token",
                });
            }

            req.user = sanitizeUser(user);
            req.accountType = accountType;

            next();
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired access token",
                error: error.message,
            });
        }
    };
};

export const verifyCustomerJWT = verifyJWT("customer");
export const verifyOwnerJWT = verifyJWT("owner");
export const verifyBarberJWT = verifyJWT("barber");
export { verifyJWT };
