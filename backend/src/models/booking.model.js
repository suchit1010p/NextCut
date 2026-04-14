import mongoose from "mongoose";

const BookingSchema = new mongoose.Schema({
    customer_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true,
    },
    batch_window_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'BatchWindow',
        required: true,
    },
    barber_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Barber',
        required: true,
    },
    estimated_total_time: {
        type: Number,
        required: true,
    },
    status: {
        type: String,
        enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
        default: 'scheduled',
    },
    booked_at: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

export const Booking = mongoose.model('Booking', BookingSchema);