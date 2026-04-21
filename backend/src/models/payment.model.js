import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema({
    booking_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Booking",
        required: true,
        unique: true,
    },
    customer_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
    },
    batch_window_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "BatchWindow",
        required: true,
    },
    saloon_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Saloon",
        required: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0,
    },
    payment_method: {
        type: String,
        enum: ["cash", "upi", "card", "wallet", "net_banking", "other"],
        default: "cash",
    },
    transaction_reference: {
        type: String,
        default: null,
        trim: true,
    },
    status: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "paid",
    },
    paid_at: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

export const Payment = mongoose.model("Payment", PaymentSchema);
