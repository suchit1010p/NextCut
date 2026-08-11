import { createAuthControllers } from "./auth.controller.factory.js";
import { BatchWindow } from "../models/batch_window.model.js";
import { Barber } from "../models/barber.model.js";
import { Booking } from "../models/booking.model.js";
import { Saloon } from "../models/saloon.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    buildActiveQueueFilter,
    normalizeQueuePositions,
} from "../utils/booking.utils.js";
import { ensureActiveSlotsForSaloons } from "../utils/slot.utils.js";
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

const getStartOfDay = (date) => {
    const nextDate = new Date(date);
    nextDate.setHours(0, 0, 0, 0);
    return nextDate;
};

const getEndOfDay = (date) => {
    const nextDate = new Date(date);
    nextDate.setHours(23, 59, 59, 999);
    return nextDate;
};

const ensureAssignedSaloon = async (barberId) => {
    const barber = await Barber.findById(barberId);

    if (!barber) {
        throw new ApiError(404, "Barber not found");
    }

    if (!barber.saloon_id) {
        throw new ApiError(409, "Barber is not assigned to any saloon");
    }

    const saloon = await Saloon.findById(barber.saloon_id);

    if (!saloon) {
        throw new ApiError(404, "Assigned saloon not found");
    }

    return { barber, saloon };
};

const parseDateInput = (value) => {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    return parsed;
};

const buildSlotDateTime = (dateValue, timeValue) => {
    if (typeof timeValue !== "string" || !timeValue.includes(":")) {
        return null;
    }

    const [hour, minute] = timeValue.split(":").map(Number);

    if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
        return null;
    }

    const baseDate = parseDateInput(dateValue);

    if (!baseDate) {
        return null;
    }

    baseDate.setHours(hour, minute, 0, 0);
    return baseDate;
};

const getBarberDashboard = asyncHandler(async (req, res) => {
    const barberId = String(req.user?._id || "");

    if (!barberId) {
        throw new ApiError(401, "Unauthorized barber request");
    }

    const barber = await Barber.findById(barberId)
        .select("_id name email phone saloon_id is_on_duty")
        .lean();

    if (!barber) {
        throw new ApiError(404, "Barber not found");
    }

    if (!barber.saloon_id) {
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    barber,
                    saloon: null,
                    bookings: [],
                    slots: [],
                    totals: {
                        bookingCount: 0,
                        completedCount: 0,
                        todayEarnings: 0,
                    },
                },
                "Barber is not assigned to any saloon yet"
            )
        );
    }

    const saloon = await Saloon.findById(barber.saloon_id).lean();
    if (saloon) {
        await ensureActiveSlotsForSaloons([saloon]);
    }

    const batchWindows = await BatchWindow.find({ saloon_id: barber.saloon_id })
        .select("_id saloon_id date start_time end_time total_capacity_minutes booked_minutes status")
        .sort({ date: -1, start_time: -1 })
        .lean();

    const batchWindowIds = batchWindows.map((batchWindow) => batchWindow._id);
    const batchWindowMap = new Map(
        batchWindows.map((batchWindow) => [String(batchWindow._id), batchWindow])
    );

    const bookings = batchWindowIds.length
        ? await Booking.find({
            batch_window_id: { $in: batchWindowIds },
        })
            .populate("customer_id", "name email phone")
            .populate("barber_id", "name email phone is_on_duty")
            .populate("service_id", "name description price duration")
            .populate("service_ids", "name description price duration")
            .sort({ booked_at: -1, createdAt: -1 })
            .lean()
        : [];

    const startOfToday = getStartOfDay(new Date());
    const endOfToday = getEndOfDay(new Date());

    const enrichedBookings = bookings.map((booking) => ({
        ...booking,
        batchWindow: batchWindowMap.get(String(booking.batch_window_id)) || null,
    }));

    const todayBookings = enrichedBookings.filter((booking) => {
        const slotDate = booking.batchWindow?.date ? new Date(booking.batchWindow.date) : null;
        return slotDate && slotDate >= startOfToday && slotDate <= endOfToday;
    });

    const todayEarnings = todayBookings
        .filter((booking) => booking.status === "completed" && booking.payment_status === "paid")
        .reduce((sum, booking) => sum + Number(booking.amount || 0), 0);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                barber,
                saloon,
                slots: batchWindows,
                bookings: enrichedBookings,
                totals: {
                    bookingCount: enrichedBookings.length,
                    completedCount: enrichedBookings.filter(
                        (booking) => booking.status === "completed"
                    ).length,
                    todayEarnings,
                },
            },
            "Barber dashboard fetched successfully"
        )
    );
});

const createBarberSlot = asyncHandler(async (req, res) => {
    const barberId = String(req.user?._id || "");

    if (!barberId) {
        throw new ApiError(401, "Unauthorized barber request");
    }

    const { saloon } = await ensureAssignedSaloon(barberId);
    const dateInput = req.body?.date;
    const startTimeInput = req.body?.startTime ?? req.body?.start_time;
    const endTimeInput = req.body?.endTime ?? req.body?.end_time;
    const statusInput = req.body?.status;

    if (!dateInput || !startTimeInput || !endTimeInput) {
        throw new ApiError(400, "date, startTime and endTime are required");
    }

    const slotDate = parseDateInput(dateInput);
    const slotStart = buildSlotDateTime(dateInput, startTimeInput);
    const slotEnd = buildSlotDateTime(dateInput, endTimeInput);

    if (!slotDate || !slotStart || !slotEnd) {
        throw new ApiError(400, "Invalid slot date or time");
    }

    if (slotEnd <= slotStart) {
        throw new ApiError(400, "endTime must be after startTime");
    }

    const overlappingSlot = await BatchWindow.findOne({
        saloon_id: saloon._id,
        date: {
            $gte: getStartOfDay(slotDate),
            $lte: getEndOfDay(slotDate),
        },
        $or: [
            {
                start_time: { $lt: slotEnd },
                end_time: { $gt: slotStart },
            },
        ],
    })
        .select("_id")
        .lean();

    if (overlappingSlot) {
        throw new ApiError(409, "Another slot already overlaps with this time range");
    }

    const slot = await BatchWindow.create({
        saloon_id: saloon._id,
        date: getStartOfDay(slotDate),
        start_time: slotStart,
        end_time: slotEnd,
        total_capacity_minutes: Math.max(0, (slotEnd.getTime() - slotStart.getTime()) / 60000),
        status: statusInput === "open" ? "open" : "closed",
    });

    return res.status(201).json(
        new ApiResponse(
            201,
            {
                slot,
                saloon,
            },
            "Slot created successfully"
        )
    );
});

const getBarberBookings = asyncHandler(async (req, res) => {
    const barberId = String(req.user?._id || "");

    if (!barberId) {
        throw new ApiError(401, "Unauthorized barber request");
    }

    const bookings = await Booking.find({
        barber_id: barberId,
        payment_status: "paid",
    })
        .populate("customer_id", "name email phone")
        .populate("barber_id", "name phone is_on_duty")
        .populate("batch_window_id", "saloon_id date start_time end_time status")
        .populate("service_id", "name description price duration")
        .populate("service_ids", "name description price duration")
        .sort({ status: 1, queue_position: 1, booked_at: -1, createdAt: -1 })
        .lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                bookings,
                totals: {
                    total: bookings.length,
                    scheduled: bookings.filter((booking) => booking.status === "scheduled").length,
                    inProgress: bookings.filter((booking) => booking.status === "in_progress").length,
                    completed: bookings.filter((booking) => booking.status === "completed").length,
                    cancelled: bookings.filter((booking) => booking.status === "cancelled").length,
                },
            },
            "Barber bookings fetched successfully"
        )
    );
});

const updateBarberSlot = asyncHandler(async (req, res) => {
    const barberId = String(req.user?._id || "");
    const { slotId } = req.params;

    if (!barberId) {
        throw new ApiError(401, "Unauthorized barber request");
    }

    if (!mongoose.isValidObjectId(slotId)) {
        throw new ApiError(400, "Invalid slot id");
    }

    const { saloon } = await ensureAssignedSaloon(barberId);
    const slot = await BatchWindow.findOne({
        _id: slotId,
        saloon_id: saloon._id,
    });

    if (!slot) {
        throw new ApiError(404, "Slot not found for this saloon");
    }

    const nextStatus = req.body?.status;
    const nextDate = req.body?.date;
    const nextStartTime = req.body?.startTime ?? req.body?.start_time;
    const nextEndTime = req.body?.endTime ?? req.body?.end_time;

    if (
        nextStatus === undefined &&
        nextDate === undefined &&
        nextStartTime === undefined &&
        nextEndTime === undefined
    ) {
        throw new ApiError(400, "At least one slot field is required");
    }

    const effectiveDate = nextDate ?? slot.date;
    const effectiveStart = nextStartTime
        ? buildSlotDateTime(effectiveDate, nextStartTime)
        : new Date(slot.start_time);
    const effectiveEnd = nextEndTime
        ? buildSlotDateTime(effectiveDate, nextEndTime)
        : new Date(slot.end_time);
    const effectiveSlotDate = parseDateInput(effectiveDate) || new Date(slot.date);

    if (!effectiveStart || !effectiveEnd || !effectiveSlotDate) {
        throw new ApiError(400, "Invalid slot date or time");
    }

    if (effectiveEnd <= effectiveStart) {
        throw new ApiError(400, "endTime must be after startTime");
    }

    const overlappingSlot = await BatchWindow.findOne({
        _id: { $ne: slot._id },
        saloon_id: saloon._id,
        date: {
            $gte: getStartOfDay(effectiveSlotDate),
            $lte: getEndOfDay(effectiveSlotDate),
        },
        start_time: { $lt: effectiveEnd },
        end_time: { $gt: effectiveStart },
    })
        .select("_id")
        .lean();

    if (overlappingSlot) {
        throw new ApiError(409, "Another slot already overlaps with this time range");
    }

    slot.date = getStartOfDay(effectiveSlotDate);
    slot.start_time = effectiveStart;
    slot.end_time = effectiveEnd;
    slot.total_capacity_minutes = Math.max(
        0,
        (effectiveEnd.getTime() - effectiveStart.getTime()) / 60000
    );

    if (nextStatus !== undefined) {
        if (!["open", "closed"].includes(String(nextStatus))) {
            throw new ApiError(400, "Valid slot status is required");
        }

        slot.status = nextStatus;
    }

    await slot.save();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                slot,
                saloon,
            },
            "Slot updated successfully"
        )
    );
});

const deleteBarberSlot = asyncHandler(async (req, res) => {
    const barberId = String(req.user?._id || "");
    const { slotId } = req.params;

    if (!barberId) {
        throw new ApiError(401, "Unauthorized barber request");
    }

    if (!mongoose.isValidObjectId(slotId)) {
        throw new ApiError(400, "Invalid slot id");
    }

    const { saloon } = await ensureAssignedSaloon(barberId);
    const slot = await BatchWindow.findOne({
        _id: slotId,
        saloon_id: saloon._id,
    });

    if (!slot) {
        throw new ApiError(404, "Slot not found for this saloon");
    }

    const bookingCount = await Booking.countDocuments({
        batch_window_id: slot._id,
        payment_status: "paid",
    });

    if (bookingCount > 0) {
        throw new ApiError(409, "Cannot delete a slot that already has bookings");
    }

    await BatchWindow.findByIdAndDelete(slot._id);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                slotId: String(slot._id),
            },
            "Slot deleted successfully"
        )
    );
});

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
            .populate("service_ids", "name description price duration")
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
        .populate("service_ids", "name description price duration")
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

const updateBarberStatus = asyncHandler(async (req, res) => {
    const barberId = req.user?._id;
    const { isOnDuty, is_on_duty } = req.body;

    const nextIsOnDuty = isOnDuty ?? is_on_duty;

    if (typeof nextIsOnDuty !== 'boolean') {
        throw new ApiError(400, "isOnDuty is required and must be a boolean");
    }

    const barber = await Barber.findByIdAndUpdate(
        barberId,
        { $set: { is_on_duty: nextIsOnDuty } },
        { returnDocument: 'after' }
    ).select("-password -refreshToken");

    if (!barber) {
        throw new ApiError(404, "Barber not found");
    }

    return res.status(200).json(
        new ApiResponse(200, barber, "Barber status updated successfully")
    );
});

export const registerBarber = barberControllers.register;
export const loginBarber = barberControllers.login;
export const refreshBarberAccessToken = barberControllers.refreshAccessToken;
export const logoutBarber = barberControllers.logout;
export const getCurrentBarber = barberControllers.getCurrentUser;
export {
    createBarberSlot,
    deleteBarberSlot,
    getBarberBookings,
    getBarberDashboard,
    updateBarberSlot,
    updateCurrentBookedCustomerStatus,
    updateBarberStatus,
};

