import mongoose, { Schema } from "mongoose";

const SaloonSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    location: {
        type: String,
        required: true,
        trim: true,
    },
    owner_id: {
        type: Schema.Types.ObjectId,
        ref: "Owner",
        required: true,
    },
    contact: {
        type: String,
        required: true,
        trim: true,
    },
    openingHours: {
        type: Schema.Types.Mixed,
        required: true,
    },
    batchDuration: {
        type: Number,
        required: true,
        min: 1,
    },
    avgRating: {
        type: Number,
        default: 4,
        min: 0,
        max: 5,
    },
    totalRatings: {
        type: Number,
        default: 0,
        min: 0,
    },
    imageUrl: {
        type: String,
        default: null,
        trim: true,
    },
    imageKey: {
        type: String,
        default: null,
        trim: true,
    },
}, { timestamps: true });

export const Saloon = mongoose.model("Saloon", SaloonSchema);

