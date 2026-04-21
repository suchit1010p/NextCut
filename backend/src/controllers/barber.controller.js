import { createAuthControllers } from "./auth.controller.factory.js";
import { BatchWindow } from "../models/batch_window.model.js";
import { Barber } from "../models/barber.model.js";
import { Booking } from "../models/booking.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    buildActiveQueueFilter,
    normalizeQueuePositions,
} from "../utils/booking.utils.js";
import mongoose from "mongoose";

const barberControllers = createAuthControllers({
    Model: Barber,
    accountType: "barber",
    registrationRequiredFields: ["name", "email", "phone", "password"],
    buildRegistrationPayload: (body) => ({
        name: body?.name,
        email: body?.email,
        phone: body?.phone,
        password: body?.password,
        saloon_id: body?.saloon_id || body?.saloonId,
        is_on_duty: body?.is_on_duty ?? body?.isOnDuty ?? false,
    }),
});

const bookingStatusTransitions = {
    scheduled: ["in_progress", "cancelled"],
    in_progress: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
};

const updateCurrentBookedCustomerStatus = asyncHandler(async (req, res) => {
    const { bookingId } = req.params;
    const nextStatus = String(req.body?.status || "").trim();
    const barberId = String(req.user?._id || "");

    if (!mongoose.isValidObjectId(bookingId)) {
        throw new ApiError(400, "Invalid booking id");
    }

    if (!nextStatus) {
        throw new ApiError(400, "status is required");
    }

    if (!["scheduled", "in_progress", "completed", "cancelled"].includes(nextStatus)) {
        throw new ApiError(400, "Invalid booking status");
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
        throw new ApiError(404, "Booking not found");
    }

    if (String(booking.barber_id) !== barberId) {
        throw new ApiError(403, "Barber can only manage their own bookings");
    }

    if (booking.payment_status !== "paid") {
        throw new ApiError(409, "Only paid bookings can be managed in the queue");
    }

    if (booking.status === nextStatus) {
        const currentBooking = await Booking.findById(bookingId)
            .populate("customer_id", "name email phone")
            .populate("barber_id", "name phone is_on_duty")
            .populate("batch_window_id", "saloon_id date start_time end_time status")
            .populate("service_id", "name description price duration")
            .lean();

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    booking: currentBooking,
                },
                "Booking status unchanged"
            )
        );
    }

    const allowedTransitions = bookingStatusTransitions[booking.status] || [];

    if (!allowedTransitions.includes(nextStatus)) {
        throw new ApiError(
            400,
            `Cannot change booking status from ${booking.status} to ${nextStatus}`
        );
    }

    const batchWindow = await BatchWindow.findById(booking.batch_window_id);

    if (!batchWindow) {
        throw new ApiError(404, "Batch window not found for this booking");
    }

    if (nextStatus === "in_progress") {
        const activeInProgressBooking = await Booking.findOne({
            barber_id: barberId,
            payment_status: "paid",
            status: "in_progress",
            _id: { $ne: bookingId },
        })
            .select("_id")
            .lean();

        if (activeInProgressBooking) {
            throw new ApiError(
                409,
                "Complete the current in-progress booking before starting another one"
            );
        }

        const nextQueuedBooking = await Booking.findOne({
            ...buildActiveQueueFilter({
                batchWindowId: booking.batch_window_id,
                barberId,
            }),
            status: "scheduled",
        })
            .sort({ queue_position: 1, booked_at: 1, createdAt: 1 })
            .select("_id")
            .lean();

        if (nextQueuedBooking && String(nextQueuedBooking._id) !== String(booking._id)) {
            throw new ApiError(409, "Please start the next queued customer first");
        }
    }

    booking.status = nextStatus;

    if (["completed", "cancelled"].includes(nextStatus)) {
        booking.queue_position = null;
    }

    await booking.save();

    if (nextStatus === "cancelled") {
        batchWindow.booked_minutes = Math.max(
            0,
            Number(batchWindow.booked_minutes || 0) - Number(booking.estimated_total_time || 0)
        );
        await batchWindow.save();
    }

    if (["completed", "cancelled"].includes(nextStatus)) {
        await normalizeQueuePositions({
            batchWindowId: booking.batch_window_id,
            barberId,
        });
    }

    const updatedBooking = await Booking.findById(bookingId)
        .populate("customer_id", "name email phone")
        .populate("barber_id", "name phone is_on_duty")
        .populate("batch_window_id", "saloon_id date start_time end_time status")
        .populate("service_id", "name description price duration")
        .lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                booking: updatedBooking,
            },
            "Booking status updated successfully"
        )
    );
});

export const registerBarber = barberControllers.register;
export const loginBarber = barberControllers.login;
export const refreshBarberAccessToken = barberControllers.refreshAccessToken;
export const logoutBarber = barberControllers.logout;
export const getCurrentBarber = barberControllers.getCurrentUser;
export { updateCurrentBookedCustomerStatus };
