import jwt from "jsonwebtoken";
import {
    attachAuthCookies,
    clearAuthCookies,
    generateTokensAndPersist,
    getAuthCookieNames,
    getRefreshTokenSecret,
    normalizeEmail,
    sanitizeUser,
} from "../utils/auth.utils.js";

const createAuthControllers = ({
    Model,
    accountType,
    registrationRequiredFields,
    buildRegistrationPayload,
}) => {
    const register = async (req, res) => {
        try {
            const payload = buildRegistrationPayload(req.body);
            const missingFields = registrationRequiredFields.filter((field) => {
                const value = payload[field];
                return value === undefined || value === null || String(value).trim() === "";
            });

            if (missingFields.length) {
                return res.status(400).json({
                    success: false,
                    message: `Missing required fields: ${missingFields.join(", ")}`,
                });
            }

            payload.email = normalizeEmail(payload.email);

            const existingUser = await Model.findOne({ email: payload.email });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: `${accountType} already exists with this email`,
                });
            }

            const user = await Model.create(payload);
            const { accessToken, refreshToken } = await generateTokensAndPersist(user);

            attachAuthCookies(res, accountType, accessToken, refreshToken);

            return res.status(201).json({
                success: true,
                message: `${accountType} registered successfully`,
                data: {
                    user: sanitizeUser(user),
                    accessToken,
                    refreshToken,
                },
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: `Unable to register ${accountType}`,
                error: error.message,
            });
        }
    };

    const login = async (req, res) => {
        try {
            const email = normalizeEmail(req.body?.email);
            const password = req.body?.password;

            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: "Email and password are required",
                });
            }

            const user = await Model.findOne({ email });

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: `${accountType} not found`,
                });
            }

            const isPasswordValid = await user.isPasswordCorrect(password);

            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials",
                });
            }

            const { accessToken, refreshToken } = await generateTokensAndPersist(user);

            attachAuthCookies(res, accountType, accessToken, refreshToken);

            return res.status(200).json({
                success: true,
                message: `${accountType} logged in successfully`,
                data: {
                    user: sanitizeUser(user),
                    accessToken,
                    refreshToken,
                },
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: `Unable to login ${accountType}`,
                error: error.message,
            });
        }
    };

    const refreshAccessToken = async (req, res) => {
        try {
            const { refreshCookieName } = getAuthCookieNames(accountType);
            const incomingRefreshToken =
                req.cookies?.[refreshCookieName] || req.body?.refreshToken;

            if (!incomingRefreshToken) {
                return res.status(401).json({
                    success: false,
                    message: "Refresh token is required",
                });
            }

            const decodedToken = jwt.verify(
                incomingRefreshToken,
                getRefreshTokenSecret()
            );

            if (decodedToken.role !== accountType) {
                return res.status(403).json({
                    success: false,
                    message: "Refresh token does not belong to this account type",
                });
            }

            const user = await Model.findById(decodedToken?._id);

            if (!user || user.refreshToken !== incomingRefreshToken) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid refresh token",
                });
            }

            const { accessToken, refreshToken } = await generateTokensAndPersist(user);

            attachAuthCookies(res, accountType, accessToken, refreshToken);

            return res.status(200).json({
                success: true,
                message: "Access token refreshed successfully",
                data: {
                    user: sanitizeUser(user),
                    accessToken,
                    refreshToken,
                },
            });
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token",
                error: error.message,
            });
        }
    };

    const logout = async (req, res) => {
        try {
            if (req.user?._id) {
                await Model.findByIdAndUpdate(
                    req.user._id,
                    { $set: { refreshToken: null } },
                    { new: true }
                );
            }

            clearAuthCookies(res, accountType);

            return res.status(200).json({
                success: true,
                message: `${accountType} logged out successfully`,
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: `Unable to logout ${accountType}`,
                error: error.message,
            });
        }
    };

    const getCurrentUser = async (req, res) => {
        return res.status(200).json({
            success: true,
            message: `${accountType} fetched successfully`,
            data: {
                user: sanitizeUser(req.user),
            },
        });
    };

    return {
        register,
        login,
        refreshAccessToken,
        logout,
        getCurrentUser,
    };
};

export { createAuthControllers };
