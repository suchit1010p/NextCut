import mongoose from "mongoose";
import { applyAuthModelHelpers } from "./helpers/auth.model.helper.js";

const BarberSchema = new mongoose.Schema({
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
    saloon_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Saloon',
        default: null,
    },
    is_on_duty: {
        type: Boolean,
        default: false,
    },
    refreshToken: {
        type: String,
        default: null,
    },
}, { timestamps: true });

applyAuthModelHelpers(BarberSchema, "barber");

export const Barber = mongoose.model('Barber', BarberSchema);
