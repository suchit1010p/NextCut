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
    saloon_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Saloon',
        required: true,
    },
    is_on_duty: {
        type: Boolean,
        default: false,
    },
    refreshToken: {
        type: String,
        required: false,
    },
}, { timestamps: true });

export const Customer = mongoose.model('Customer', CustomerSchema);