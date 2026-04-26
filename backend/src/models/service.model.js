import mongoose from "mongoose";

const ServiceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    duration: {
        type: Number,
        required: true,
        min: 1,
    },
    is_available: {
        type: Boolean,
        default: true,
    },
    sum_of_ratings: {
        type: Number,
        default: 0
    },
    total_ratings: {
        type: Number,
        default: 0
    },
    saloon_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Saloon',
        required: true,
    },
}, { timestamps: true });

export const Service = mongoose.model('Service', ServiceSchema);
