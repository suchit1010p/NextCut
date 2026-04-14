const getCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
});

const getAuthCookieNames = (accountType) => ({
    accessCookieName: `${accountType}AccessToken`,
    refreshCookieName: `${accountType}RefreshToken`,
});

const sanitizeUser = (userDocument) => {
    const user = userDocument?.toObject ? userDocument.toObject() : { ...userDocument };

    delete user.password;
    delete user.refreshToken;

    return user;
};

const generateTokensAndPersist = async (userDocument) => {
    const accessToken = userDocument.generateAccessToken();
    const refreshToken = userDocument.generateRefreshToken();

    userDocument.refreshToken = refreshToken;
    await userDocument.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
};

const attachAuthCookies = (response, accountType, accessToken, refreshToken) => {
    const cookieOptions = getCookieOptions();
    const { accessCookieName, refreshCookieName } = getAuthCookieNames(accountType);

    response.cookie(accessCookieName, accessToken, cookieOptions);
    response.cookie(refreshCookieName, refreshToken, cookieOptions);

    return response;
};

const clearAuthCookies = (response, accountType) => {
    const cookieOptions = getCookieOptions();
    const { accessCookieName, refreshCookieName } = getAuthCookieNames(accountType);

    response.clearCookie(accessCookieName, cookieOptions);
    response.clearCookie(refreshCookieName, cookieOptions);

    return response;
};

const getAccessTokenSecret = () =>
    process.env.ACCESS_TOKEN_SECRET || "development-access-token-secret";

const getRefreshTokenSecret = () =>
    process.env.REFRESH_TOKEN_SECRET || "development-refresh-token-secret";

const normalizeEmail = (email = "") => email.trim().toLowerCase();

export {
    attachAuthCookies,
    clearAuthCookies,
    generateTokensAndPersist,
    getAccessTokenSecret,
    getAuthCookieNames,
    getRefreshTokenSecret,
    normalizeEmail,
    sanitizeUser,
};
