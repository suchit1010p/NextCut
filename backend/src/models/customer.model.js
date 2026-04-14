import mongoose from "mongoose";
import { applyAuthModelHelpers } from "./helpers/auth.model.helper.js";

const CustomerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    phone: {
        type: String,
        required: true,
        trim: true,
    },
    password: {
        type: String,
        required: true,
        minlength: 6,
    },
    refreshToken: {
        type: String,
        default: null,
    },
}, { timestamps: true });

applyAuthModelHelpers(CustomerSchema, "customer");

export const Customer = mongoose.model('Customer', CustomerSchema);
