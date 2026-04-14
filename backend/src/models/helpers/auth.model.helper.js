import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const getAccessTokenSecret = () =>
    process.env.ACCESS_TOKEN_SECRET || "development-access-token-secret";

const getRefreshTokenSecret = () =>
    process.env.REFRESH_TOKEN_SECRET || "development-refresh-token-secret";

const getAccessTokenExpiry = () =>
    process.env.ACCESS_TOKEN_EXPIRY || "15m";

const getRefreshTokenExpiry = () =>
    process.env.REFRESH_TOKEN_EXPIRY || "7d";

const applyAuthModelHelpers = (schema, accountType) => {
    schema.pre("save", async function savePassword(next) {
        if (!this.isModified("password")) {
            return next();
        }

        this.password = await bcrypt.hash(this.password, 10);
        next();
    });

    schema.methods.isPasswordCorrect = async function isPasswordCorrect(password) {
        return bcrypt.compare(password, this.password);
    };

    schema.methods.generateAccessToken = function generateAccessToken() {
        return jwt.sign(
            {
                _id: this._id.toString(),
                email: this.email,
                role: accountType,
            },
            getAccessTokenSecret(),
            {
                expiresIn: getAccessTokenExpiry(),
            }
        );
    };

    schema.methods.generateRefreshToken = function generateRefreshToken() {
        return jwt.sign(
            {
                _id: this._id.toString(),
                role: accountType,
            },
            getRefreshTokenSecret(),
            {
                expiresIn: getRefreshTokenExpiry(),
            }
        );
    };
};

export { applyAuthModelHelpers };
