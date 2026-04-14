import mongoose from 'mongoose';

const OwnerSchema = new mongoose.Schema({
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

export const Owner = mongoose.model('Owner', OwnerSchema);
