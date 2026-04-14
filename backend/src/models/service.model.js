import mongoose from "mongoose";

const ServiceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    price: {
        type: Number,
        required: true,
    },
    duration: {
        type: Number,
        required: true,
    },
    is_available: {
        type: Boolean,
        default: true,
    },
    saloon_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Saloon',
        required: true,
    },
}, { timestamps: true });

export const Service = mongoose.model('Service', ServiceSchema);