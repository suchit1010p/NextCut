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
    service_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        default: null,
    },
    service_ids: {
        type: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Service',
        }],
        default: [],
    },
    estimated_total_time: {
        type: Number,
        required: true,
    },
    amount: {
        type: Number,
        default: 0,
        min: 0,
    },
    payment_status: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending',
    },
    queue_position: {
        type: Number,
        default: null,
        min: 1,
    },
    queue_joined_at: {
        type: Date,
        default: null,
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
    is_rated: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });

BookingSchema.index({
    batch_window_id: 1,
    barber_id: 1,
    payment_status: 1,
    status: 1,
    queue_position: 1,
});

BookingSchema.index({
    customer_id: 1,
    batch_window_id: 1,
    status: 1,
});

export const Booking = mongoose.model('Booking', BookingSchema);
