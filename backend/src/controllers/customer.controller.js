import { createAuthControllers } from "./auth.controller.factory.js";
import { Barber } from "../models/barber.model.js";
import { BatchWindow } from "../models/batch_window.model.js";
import { Booking } from "../models/booking.model.js";
import { Customer } from "../models/customer.model.js";
import { Payment } from "../models/payment.model.js";
import { Saloon } from "../models/saloon.model.js";
import { Service } from "../models/service.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ACTIVE_QUEUE_BOOKING_STATUSES, getNextQueuePosition } from "../utils/booking.utils.js";
import { buildSaloonRecommendationsForCustomer } from "../recommandation-service/recommand.js";
import { ensureActiveSlotsForSaloons } from "../utils/slot.utils.js";
import mongoose from "mongoose";

const customerControllers = createAuthControllers({
    Model: Customer,
    accountType: "customer",
    registrationRequiredFields: ["name", "email", "phone", "password"],
    buildRegistrationPayload: (body) => ({
        name: body?.name,
        email: body?.email,
        phone: body?.phone,
        password: body?.password,
    }),
});

const customerSaloonProjection =
    "_id name location contact openingHours batchDuration imageUrl avgRating totalRatings createdAt updatedAt";

const customerServiceProjection =
    "_id name description price duration is_available saloon_id sum_of_ratings total_ratings createdAt updatedAt";

const customerBarberProjection =
    "_id name phone saloon_id is_on_duty createdAt updatedAt";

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

const getSaloonsForCustomers = asyncHandler(async (req, res) => {
    const saloons = await Saloon.find({})
        .select(customerSaloonProjection)
        .sort({ createdAt: -1 })
        .lean();

    await ensureActiveSlotsForSaloons(saloons);

    const saloonIds = saloons.map((saloon) => saloon._id);
    const currentDate = new Date();
    const validSlots = saloonIds.length
        ? await BatchWindow.find({
            saloon_id: { $in: saloonIds },
            end_time: { $gte: currentDate },
        })
            .sort({ start_time: 1, createdAt: -1 })
            .lean()
        : [];

    const slotBySaloonId = new Map();

    validSlots.forEach((slot) => {
        const saloonId = String(slot.saloon_id);

        if (!slotBySaloonId.has(saloonId)) {
            slotBySaloonId.set(saloonId, slot);
        }
    });

    const saloonsWithSlotSummary = saloons.map((saloon) => {
        const slot = slotBySaloonId.get(String(saloon._id)) || null;

        if (!slot) {
            return {
                ...saloon,
                slotSummary: null,
            };
        }

        const startTime = new Date(slot.start_time);
        const endTime = new Date(slot.end_time);
        const isActive = currentDate >= startTime && currentDate <= endTime;
        const remainingMinutes = Math.max(
            0,
            Math.ceil((endTime.getTime() - currentDate.getTime()) / 60000)
        );
        const bookedMinutes = Number(slot.booked_minutes || 0);
        const totalCapacityMinutes = Number(slot.total_capacity_minutes || 0);
        const availableMinutes = Math.max(0, totalCapacityMinutes - bookedMinutes);

        return {
            ...saloon,
            slotSummary: {
                _id: slot._id,
                status: slot.status,
                date: slot.date,
                start_time: slot.start_time,
                end_time: slot.end_time,
                total_capacity_minutes: totalCapacityMinutes,
                booked_minutes: bookedMinutes,
                available_minutes: availableMinutes,
                remaining_minutes: remainingMinutes,
                timing_state: isActive ? "active" : "upcoming",
            },
        };
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                saloons: saloonsWithSlotSummary,
            },
            "Saloons fetched successfully"
        )
    );
});

const getSaloonDetailsForCustomer = asyncHandler(async (req, res) => {
    const { saloonId } = req.params;

    if (!mongoose.isValidObjectId(saloonId)) {
        throw new ApiError(400, "Invalid saloon id");
    }

    const saloon = await Saloon.findById(saloonId)
        .select(customerSaloonProjection)
        .lean();

    if (!saloon) {
        throw new ApiError(404, "Saloon not found");
    }

    await ensureActiveSlotsForSaloons([saloon]);

    const services = await Service.find({ saloon_id: saloonId })
        .select(customerServiceProjection)
        .sort({ is_available: -1, name: 1 })
        .lean();

    const slots = await BatchWindow.find({
        saloon_id: saloonId,
        end_time: { $gte: new Date() },
    })
        .sort({ start_time: 1, createdAt: 1 })
        .lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                saloon,
                services,
                slots,
            },
            "Saloon details fetched successfully"
        )
    );
});

const getBarbersForSelectedSaloon = asyncHandler(async (req, res) => {
    const { saloonId } = req.params;

    if (!mongoose.isValidObjectId(saloonId)) {
        throw new ApiError(400, "Invalid saloon id");
    }

    const saloon = await Saloon.findById(saloonId)
        .select(customerSaloonProjection)
        .lean();

    if (!saloon) {
        throw new ApiError(404, "Saloon not found");
    }

    const barbers = await Barber.find({ saloon_id: saloonId })
        .select(customerBarberProjection)
        .sort({ is_on_duty: -1, name: 1 })
        .lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                saloon,
                barbers,
            },
            "Barbers fetched successfully"
        )
    );
});

const getCustomersPresentInBatchWindow = asyncHandler(async (req, res) => {
    const { batchWindowId } = req.params;

    if (!mongoose.isValidObjectId(batchWindowId)) {
        throw new ApiError(400, "Invalid batch window id");
    }

    const batchWindow = await BatchWindow.findById(batchWindowId)
        .populate("saloon_id", customerSaloonProjection)
        .lean();

    if (!batchWindow) {
        throw new ApiError(404, "Batch window not found");
    }

    const bookings = await Booking.find({
        batch_window_id: batchWindowId,
        payment_status: "paid",
        status: { $in: ACTIVE_QUEUE_BOOKING_STATUSES },
    })
        .populate("customer_id", "name email phone")
        .populate("barber_id", "name phone is_on_duty")
        .sort({ queue_position: 1, booked_at: 1, createdAt: 1 })
        .lean();

    const customers = bookings.map((booking) => ({
        booking_id: booking._id,
        queue_position: booking.queue_position,
        status: booking.status,
        payment_status: booking.payment_status,
        estimated_total_time: booking.estimated_total_time,
        amount: booking.amount || 0,
        booked_at: booking.booked_at,
        customer: booking.customer_id,
        barber: booking.barber_id,
    }));

    const activeQueueCount = customers.filter((customer) =>
        ACTIVE_QUEUE_BOOKING_STATUSES.includes(customer.status)
    ).length;

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                batchWindow,
                customers,
                totals: {
                    totalPaidCustomers: customers.length,
                    activeQueueCount,
                },
            },
            "Batch window customers fetched successfully"
        )
    );
});

const createPaidBookingAndAddToQueue = asyncHandler(async (req, res) => {

    const batchWindowId = req.body?.batch_window_id || req.body?.batchWindowId;
    const barberId = req.body?.barber_id || req.body?.barberId;
    const serviceId = req.body?.service_id || req.body?.serviceId || null;
    const serviceIdsInput = req.body?.service_ids || req.body?.serviceIds || [];
    const estimatedTotalTimeInput =
        req.body?.estimated_total_time ?? req.body?.estimatedTotalTime;

    const amountInput =
        req.body?.amount ??
        req.body?.total_amount ??
        req.body?.totalAmount ??
        req.body?.price;

    const paymentMethod =
        req.body?.payment_method || req.body?.paymentMethod || "cash";

    const transactionReference =
        req.body?.transaction_reference || req.body?.transactionReference || null;

    const customerId = req.user?._id;

    if (!customerId) {
        throw new ApiError(401, "Unauthorized customer request");
    }

    if (!mongoose.isValidObjectId(batchWindowId) || !mongoose.isValidObjectId(barberId)) {
        throw new ApiError(400, "Valid batch window id and barber id are required");
    }

    // this give array as output whether serviceIdsInput is array or single value or not provided at all, it also filters out any falsy values like null, undefined, empty string etc. from the array
    const normalizedServiceIds = Array.isArray(serviceIdsInput)
        ? serviceIdsInput.filter(Boolean): serviceIdsInput ? [serviceIdsInput]: [];


    if (serviceId) {
        normalizedServiceIds.push(serviceId);
    }

    const uniqueServiceIds = [...new Set(normalizedServiceIds.map((value) => String(value)))];

    if (uniqueServiceIds.some((value) => !mongoose.isValidObjectId(value))) {
        throw new ApiError(400, "Invalid service id");
    }


    const batchWindow = await BatchWindow.findById(batchWindowId);

    if (!batchWindow) {
        throw new ApiError(404, "Batch window not found");
    }

    if (batchWindow.status !== "open") {
        throw new ApiError(409, "This batch window is not open for booking");
    }

    const barber = await Barber.findOne({
        _id: barberId,
        saloon_id: batchWindow.saloon_id,
    })
        .select(customerBarberProjection)
        .lean();

    if (!barber) {
        throw new ApiError(404, "Barber not found for the selected saloon");
    }

    if (!barber.is_on_duty) {
        throw new ApiError(409, "Selected barber is currently off duty");
    }

    let services = [];

    if (uniqueServiceIds.length) {
        services = await Service.find({
            _id: { $in: uniqueServiceIds },
            saloon_id: batchWindow.saloon_id,
            is_available: true,
        })
            .select(customerServiceProjection)
            .lean();

        if (services.length !== uniqueServiceIds.length) {
            throw new ApiError(404, "One or more selected services were not found for this saloon");
        }
    }

    const estimatedTotalTime = services.length
        ? services.reduce((sum, service) => sum + Number(service.duration || 0), 0)
        : Number(estimatedTotalTimeInput);
    const amount = services.length
        ? services.reduce((sum, service) => sum + Number(service.price || 0), 0)
        : Number(amountInput);

    if (!Number.isFinite(estimatedTotalTime) || estimatedTotalTime <= 0) {
        throw new ApiError(400, "estimated_total_time must be a positive number");
    }

    if (!Number.isFinite(amount) || amount < 0) {
        throw new ApiError(400, "amount must be a valid non-negative number");
    }

    const existingActiveBooking = await Booking.findOne({
        customer_id: customerId,
        batch_window_id: batchWindowId,
        payment_status: "paid",
        status: { $in: ACTIVE_QUEUE_BOOKING_STATUSES },
    })
        .select("_id")
        .lean();

    if (existingActiveBooking) {
        throw new ApiError(409, "Customer already has an active booking in this batch window");
    }

    const updatedBookedMinutes =
        Number(batchWindow.booked_minutes || 0) + estimatedTotalTime;

    if (updatedBookedMinutes > Number(batchWindow.total_capacity_minutes || 0)) {
        throw new ApiError(409, "Selected batch window does not have enough capacity");
    }

    const queuePosition = await getNextQueuePosition({
        batchWindowId,
        barberId,
    });

    const booking = await Booking.create({
        customer_id: customerId,
        batch_window_id: batchWindowId,
        barber_id: barberId,
        service_id: services[0]?._id || null,
        service_ids: services.map((service) => service._id),
        estimated_total_time: estimatedTotalTime,
        amount,
        payment_status: "paid",
        queue_position: queuePosition,
        queue_joined_at: new Date(),
        status: "scheduled",
    });

    let payment = null;

    try {
        payment = await Payment.create({
            booking_id: booking._id,
            customer_id: customerId,
            batch_window_id: batchWindowId,
            saloon_id: batchWindow.saloon_id,
            amount,
            payment_method: paymentMethod,
            transaction_reference: transactionReference,
            status: "paid",
            paid_at: new Date(),
        });

        batchWindow.booked_minutes = updatedBookedMinutes;
        await batchWindow.save();
    } catch (error) {
        if (payment?._id) {
            await Payment.findByIdAndDelete(payment._id);
        }

        await Booking.findByIdAndDelete(booking._id);
        throw error;
    }

    const populatedBooking = await Booking.findById(booking._id)
        .populate("customer_id", "name email phone")
        .populate("barber_id", "name phone is_on_duty")
        .populate({
            path: "batch_window_id",
            populate: {
                path: "saloon_id",
                select: customerSaloonProjection
            }
        })
        .populate("service_id", customerServiceProjection)
        .populate("service_ids", customerServiceProjection)
        .lean();

    return res.status(201).json(
        new ApiResponse(
            201,
            {
                booking: populatedBooking,
                payment,
                queue: {
                    position: queuePosition,
                    customersAhead: Math.max(0, queuePosition - 1),
                },
            },
            "Paid booking added to queue successfully"
        )
    );
});

const getMyBookings = asyncHandler(async (req, res) => {
    const customerId = req.user?._id;

    if (!customerId) {
        throw new ApiError(401, "Unauthorized customer request");
    }

    const customerObjectId = new mongoose.Types.ObjectId(String(customerId));

    const bookings = await Booking.find({ customer_id: customerObjectId })
        .populate("barber_id", "name phone is_on_duty")
        .populate({
            path: "batch_window_id",
            populate: {
                path: "saloon_id",
                select: customerSaloonProjection
            }
        })
        .populate("service_ids", "name duration price")
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json(
        new ApiResponse(200, { bookings }, "Bookings fetched successfully")
    );
});

const getRecommendedSaloons = asyncHandler(async (req, res) => {
    const customerId = req.user?._id;

    if (!customerId) {
        throw new ApiError(401, "Unauthorized customer request");
    }

    const recommendationsPayload = await buildSaloonRecommendationsForCustomer({
        customerId,
        limit: req.query?.limit,
        alternativesLimit: req.query?.alternativesLimit,
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            recommendationsPayload,
            "Saloon recommendations fetched successfully"
        )
    );
});

const getBookingLiveStatus = asyncHandler(async (req, res) => {
    const { bookingId } = req.params;

    if (!mongoose.isValidObjectId(bookingId)) {
        throw new ApiError(400, "Invalid booking id");
    }

    const booking = await Booking.findById(bookingId)
        .populate("customer_id", "name phone")
        .populate("barber_id", "name phone is_on_duty")
        .populate({
            path: "batch_window_id",
            populate: {
                path: "saloon_id",
                select: customerSaloonProjection
            }
        })
        .populate("service_ids", "name duration price")
        .lean();

    if (!booking) {
        throw new ApiError(404, "Booking not found");
    }

    // Get current queue state for this window and barber
    const currentQueue = await Booking.find({
        batch_window_id: booking.batch_window_id._id,
        barber_id: booking.barber_id._id,
        status: { $in: ACTIVE_QUEUE_BOOKING_STATUSES },
        payment_status: "paid"
    })
        .sort({ queue_position: 1, booked_at: 1 })
        .select("_id queue_position status estimated_total_time")
        .lean();

    const myIndex = currentQueue.findIndex(b => String(b._id) === String(bookingId));
    const myPosition = myIndex + 1;
    const customersAhead = myIndex > 0 ? myIndex : 0;

    // Estimated wait time logic: Sum of durations of services for customers ahead
    const bookingsAhead = myIndex > 0 ? currentQueue.slice(0, myIndex) : [];
    const totalWaitTime = bookingsAhead.reduce((sum, b) => sum + (Number(b.estimated_total_time) || 0), 0);

    return res.status(200).json(
        new ApiResponse(200, {
            booking,
            liveStatus: {
                currentPosition: myPosition,
                customersAhead,
                estimatedWaitTime: totalWaitTime,
                isCurrentlyServing: booking.status === 'in-progress'
            }
        }, "Booking live status fetched successfully")
    );
});

const rateServices = asyncHandler(async (req, res) => {
    const { bookingId } = req.params;
    const { ratings } = req.body; // Array of { serviceId, rating }

    if (!mongoose.isValidObjectId(bookingId)) {
        throw new ApiError(400, "Invalid booking id");
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw new ApiError(404, "Booking not found");
    }

    if (booking.status !== "completed") {
        throw new ApiError(400, "Cannot rate services for a booking that is not completed");
    }

    if (booking.is_rated) {
        throw new ApiError(400, "This booking has already been rated");
    }

    const customerId = req.user?._id;
    if (String(booking.customer_id) !== String(customerId)) {
        throw new ApiError(403, "You are not authorized to rate this booking");
    }

    if (!Array.isArray(ratings) || ratings.length === 0) {
        throw new ApiError(400, "Ratings are required");
    }

    // Process each rating
    let totalServiceRating = 0;
    let ratingCount = 0;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        for (const item of ratings) {
            const { serviceId, rating } = item;
            if (!mongoose.isValidObjectId(serviceId) || typeof rating !== "number" || rating < 1 || rating > 5) {
                continue;
            }

            const service = await Service.findById(serviceId).session(session);
            if (service) {
                service.sum_of_ratings = (service.sum_of_ratings || 0) + rating;
                service.total_ratings = (service.total_ratings || 0) + 1;
                await service.save({ session });
                
                totalServiceRating += rating;
                ratingCount += 1;
            }
        }

        if (ratingCount > 0) {
            const avgRatingForThisBooking = totalServiceRating / ratingCount;
            
            // Find saloon
            const batchWindow = await BatchWindow.findById(booking.batch_window_id).session(session);
            if (batchWindow) {
                const saloon = await Saloon.findById(batchWindow.saloon_id).session(session);
                if (saloon) {
                    const currentTotalSum = (saloon.avgRating || 0) * (saloon.totalRatings || 0);
                    saloon.totalRatings = (saloon.totalRatings || 0) + 1;
                    saloon.avgRating = (currentTotalSum + avgRatingForThisBooking) / saloon.totalRatings;
                    await saloon.save({ session });
                }
            }
        }

        booking.is_rated = true;
        await booking.save({ session });

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json(
            new ApiResponse(200, {}, "Ratings submitted successfully")
        );
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        throw error;
    }
});

const cancelBooking = asyncHandler(async (req, res) => {
    const { bookingId } = req.params;
    const customerId = req.user?._id;

    if (!mongoose.isValidObjectId(bookingId)) {
        throw new ApiError(400, "Invalid booking id");
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
        throw new ApiError(404, "Booking not found");
    }

    if (String(booking.customer_id) !== String(customerId)) {
        throw new ApiError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status !== "scheduled") {
        throw new ApiError(400, `Cannot cancel a booking that is ${booking.status}`);
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        booking.status = "cancelled";
        await booking.save({ session });

        // Restore batch window capacity
        const batchWindow = await BatchWindow.findById(booking.batch_window_id).session(session);
        if (batchWindow) {
            batchWindow.booked_minutes = Math.max(0, (batchWindow.booked_minutes || 0) - (booking.estimated_total_time || 0));
            await batchWindow.save({ session });
        }

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json(
            new ApiResponse(200, { booking }, "Booking cancelled successfully")
        );
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        throw error;
    }
});

const changeCustomerPassword = asyncHandler(async (req, res) => {
    const customerId = req.user?._id;
    const currentPassword = req.body?.currentPassword || req.body?.current_password;
    const newPassword = req.body?.newPassword || req.body?.new_password;

    if (!customerId) {
        throw new ApiError(401, "Unauthorized customer request");
    }

    if (!currentPassword || !newPassword) {
        throw new ApiError(400, "Current password and new password are required");
    }

    if (String(newPassword).length < 6) {
        throw new ApiError(400, "New password must be at least 6 characters");
    }

    if (currentPassword === newPassword) {
        throw new ApiError(400, "New password must be different from current password");
    }

    const customer = await Customer.findById(customerId);

    if (!customer) {
        throw new ApiError(404, "Customer not found");
    }

    const isPasswordValid = await customer.isPasswordCorrect(currentPassword);

    if (!isPasswordValid) {
        throw new ApiError(401, "Current password is incorrect");
    }

    customer.password = newPassword;
    await customer.save();

    return res.status(200).json(
        new ApiResponse(200, null, "Password changed successfully")
    );
});

export const registerCustomer = customerControllers.register;
export const loginCustomer = customerControllers.login;
export const refreshCustomerAccessToken = customerControllers.refreshAccessToken;
export const logoutCustomer = customerControllers.logout;
export const getCurrentCustomer = customerControllers.getCurrentUser;
export {
    createPaidBookingAndAddToQueue,
    getBarbersForSelectedSaloon,
    getCustomersPresentInBatchWindow,
    getSaloonsForCustomers,
    getSaloonDetailsForCustomer,
    getRecommendedSaloons,
    getBookingLiveStatus,
    getMyBookings,
    rateServices,
    cancelBooking,
    changeCustomerPassword,
};
