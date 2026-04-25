import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    attachAuthCookies,
    clearAuthCookies,
    generateTokensAndPersist,
    getAuthCookieNames,
    getRefreshTokenSecret,
    normalizeEmail,
    sanitizeUser,
} from "../utils/auth.utils.js";

const createAuthControllers = ({ Model, accountType, registrationRequiredFields, buildRegistrationPayload,}) => {
    
    const register = asyncHandler(async (req, res) => {
        const payload = buildRegistrationPayload(req.body);
        const missingFields = registrationRequiredFields.filter((field) => {
            const value = payload[field];
            return value === undefined || value === null || String(value).trim() === "";
        });

        if (missingFields.length) {
            throw new ApiError(400, `Missing required fields: ${missingFields.join(", ")}`);
        }

        payload.email = normalizeEmail(payload.email);

        const existingUser = await Model.findOne({ email: payload.email });

        if (existingUser) {
            throw new ApiError(409, `${accountType} already exists with this email`);
        }

        const user = await Model.create(payload);
        const { accessToken, refreshToken } = await generateTokensAndPersist(user);

        attachAuthCookies(res, accountType, accessToken, refreshToken);

        return res.status(201).json(
            new ApiResponse(201, {
                user: sanitizeUser(user),
                accessToken,
                refreshToken,
            }, `${accountType} registered successfully`)
        );
    });

    const login = asyncHandler(async (req, res) => {
        const email = normalizeEmail(req.body?.email);
        const password = req.body?.password;

        if (!email || !password) {
            throw new ApiError(400, "Email and password are required");
        }

        const user = await Model.findOne({ email });

        if (!user) {
            throw new ApiError(404, `${accountType} not found`);
        }

        const isPasswordValid = await user.isPasswordCorrect(password);

        if (!isPasswordValid) {
            throw new ApiError(401, "Invalid credentials");
        }

        const { accessToken, refreshToken } = await generateTokensAndPersist(user);

        attachAuthCookies(res, accountType, accessToken, refreshToken);

        return res.status(200).json(
            new ApiResponse(200, {
                user: sanitizeUser(user),
                accessToken,
                refreshToken,
            }, `${accountType} logged in successfully`)
        );
    });

    const refreshAccessToken = asyncHandler(async (req, res) => {
        const { refreshCookieName } = getAuthCookieNames(accountType);
        const incomingRefreshToken =
            req.cookies?.[refreshCookieName] || req.body?.refreshToken;

        if (!incomingRefreshToken) {
            throw new ApiError(401, "Refresh token is required");
        }

        let decodedToken;

        try {
            decodedToken = jwt.verify(
                incomingRefreshToken,
                getRefreshTokenSecret()
            );
        } catch {
            throw new ApiError(401, "Invalid or expired refresh token");
        }

        if (decodedToken.role !== accountType) {
            throw new ApiError(403, "Refresh token does not belong to this account type");
        }

        const user = await Model.findById(decodedToken?._id);

        if (!user || user.refreshToken !== incomingRefreshToken) {
            throw new ApiError(401, "Invalid refresh token");
        }

        const { accessToken, refreshToken } = await generateTokensAndPersist(user);

        attachAuthCookies(res, accountType, accessToken, refreshToken);

        return res.status(200).json(
            new ApiResponse(200, {
                user: sanitizeUser(user),
                accessToken,
                refreshToken,
            }, "Access token refreshed successfully")
        );
    });

    const logout = asyncHandler(async (req, res) => {
        if (req.user?._id) {
            await Model.findByIdAndUpdate(
                req.user._id,
                { $set: { refreshToken: null } },
                { returnDocument: 'after' }
            );

        }

        clearAuthCookies(res, accountType);

        return res.status(200).json(
            new ApiResponse(200, null, `${accountType} logged out successfully`)
        );
    });

    const getCurrentUser = asyncHandler(async (req, res) => {
        return res.status(200).json(
            new ApiResponse(200, {
                user: sanitizeUser(req.user),
            }, `${accountType} fetched successfully`)
        );
    });

    return {
        register,
        login,
        refreshAccessToken,
        logout,
        getCurrentUser,
    };
};

export { createAuthControllers };
