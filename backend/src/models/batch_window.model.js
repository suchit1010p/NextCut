import mongoose from "mongoose";

const BatchWindowSchema = new mongoose.Schema({
    saloon_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Saloon',
        required: true,
    },
    date: {
        type: Date,
        required: true,
    },
    start_time: {
        type: Date,
        required: true,
    },
    end_time: {
        type: Date,
        required: true,
    },
    total_capacity_minutes: {
        type: Number,
        default: function () {
            if (!this.start_time || !this.end_time) {
                return 0;
            }

            return Math.max(
                0,
                (this.end_time.getTime() - this.start_time.getTime()) / 60000
            );
        },
    },
    booked_minutes: {
        type: Number,
        default: 0,
    },
    status: {
        type: String,
        enum: ['open', 'closed'],
        default: 'closed',
    },
}, { timestamps: true });

export const BatchWindow = mongoose.model('BatchWindow', BatchWindowSchema);
