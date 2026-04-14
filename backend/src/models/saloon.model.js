import mongoose, { Schema } from 'mongoose';

const SaloonSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    location: {
        type: String,
        required: true,
    },
    owner_id: {
        type: Schema.Types.ObjectId,
        ref: 'Owner',
        required: true,
    },
    contact: {
        type: String,
        required: true,
    },
    openingHours: {
        type: TimeRanges,
        required: true,
    },
    batchDuration: {
        type: Number,
        required: true,
    },
    imageUrl: {
        type: String,
        required: false,
    },
}, { timestamps: true });

export const Saloon = mongoose.model('Saloon', SaloonSchema);

