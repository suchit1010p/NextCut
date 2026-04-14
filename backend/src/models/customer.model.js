import mongoose from "mongoose";

const CustomerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    phone: {
        type: String,
        required: true,
    },
    refreshToken: {
        type: String,
        required: false,
    },
}, { timestamps: true });

export const Customer = mongoose.model('Customer', CustomerSchema);