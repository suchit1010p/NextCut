import { createAuthControllers } from "./auth.controller.factory.js";
import { Owner } from "../models/owner.model.js";
import { Saloon } from "../models/saloon.model.js";
import { Service } from "../models/service.model.js";
import { Barber } from "../models/barber.model.js";
import { BatchWindow } from "../models/batch_window.model.js";
import { Booking } from "../models/booking.model.js";
import { sanitizeUser } from "../utils/auth.utils.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import mongoose from "mongoose";

const ownerControllers = createAuthControllers({
    Model: Owner,
    accountType: "owner",
    registrationRequiredFields: ["name", "email", "phone", "password"],
    buildRegistrationPayload: (body) => ({
        name: body?.name,
        email: body?.email,
        phone: body?.phone,
        password: body?.password,
    }),
});

const getOwnerId = (req) => String(req.user?._id || "");

const parseOpeningHours = (openingHours) => {
    if (typeof openingHours === "string") {
        try {
            return JSON.parse(openingHours);
        } catch {
            return null;
        }
    }

    return openingHours;
};

const getBookingAmount = (booking) => {
    const candidates = [
        booking?.amount,
        booking?.total_amount,
        booking?.totalAmount,
        booking?.price,
    ];

    const parsedAmount = candidates
        .map((value) => Number(value))
        .find((value) => Number.isFinite(value) && value >= 0);

    return parsedAmount ?? 0;
};

const getOwnerOverview = asyncHandler(async (req, res) => {
    const ownerId = getOwnerId(req);

    if (!ownerId) {
        throw new ApiError(401, "Unauthorized owner request");
    }

    const saloons = await Saloon.find({ owner_id: ownerId })
        .sort({ createdAt: -1 })
        .lean();

    const saloonIds = saloons.map((saloon) => saloon._id);

    const [services, assignedBarbers, availableBarbers] = await Promise.all([
        saloonIds.length
            ? Service.find({ saloon_id: { $in: saloonIds } }).sort({ name: 1 }).lean()
            : [],
        saloonIds.length
            ? Barber.find({ saloon_id: { $in: saloonIds } })
                .select("_id name email phone saloon_id is_on_duty createdAt updatedAt")
                .sort({ name: 1 })
                .lean()
            : [],
        Barber.find({
            $or: [
                { saloon_id: null },
                { saloon_id: { $exists: false } },
            ],
        })
            .select("_id name email phone saloon_id is_on_duty createdAt updatedAt")
            .sort({ name: 1 })
            .lean(),
    ]);

    const servicesBySaloon = services.reduce((accumulator, service) => {
        const saloonId = String(service.saloon_id);
        accumulator[saloonId] = accumulator[saloonId] || [];
        accumulator[saloonId].push(service);
        return accumulator;
    }, {});

    const barbersBySaloon = assignedBarbers.reduce((accumulator, barber) => {
        const saloonId = String(barber.saloon_id);
        accumulator[saloonId] = accumulator[saloonId] || [];
        accumulator[saloonId].push(barber);
        return accumulator;
    }, {});

    const overview = saloons.map((saloon) => ({
        ...saloon,
        services: servicesBySaloon[String(saloon._id)] || [],
        barbers: barbersBySaloon[String(saloon._id)] || [],
    }));

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                saloons: overview,
                availableBarbers,
            },
            "Owner overview fetched successfully"
        )
    );
});

const createSaloon = asyncHandler(async (req, res) => {
    const {
        name,
        location,
        contact,
        openingHours,
        batchDuration,
        imageUrl,
        imageKey,
    } = req.body;

    if (!name || !location || !contact || openingHours === undefined || batchDuration === undefined) {
        throw new ApiError(400, "name, location, contact, openingHours and batchDuration are required");
    }

    const parsedOpeningHours = parseOpeningHours(openingHours);
    const parsedBatchDuration = Number(batchDuration);

    if (!parsedOpeningHours || typeof parsedOpeningHours !== "object") {
        throw new ApiError(400, "openingHours must be a valid object or JSON string");
    }

    if (!Number.isFinite(parsedBatchDuration) || parsedBatchDuration <= 0) {
        throw new ApiError(400, "batchDuration must be a positive number");
    }

    const saloon = await Saloon.create({
        name: String(name).trim(),
        location: String(location).trim(),
        contact: String(contact).trim(),
        openingHours: parsedOpeningHours,
        batchDuration: parsedBatchDuration,
        owner_id: getOwnerId(req),
        imageUrl: imageUrl || req.body?.image_url || null,
        imageKey: imageKey || req.body?.image_key || null,
    });

    return res.status(201).json(
        new ApiResponse(201, {
            saloon,
        }, "Saloon created successfully")
    );
});

const updateSaloonDetails = asyncHandler(async (req, res) => {
    const { saloonId } = req.params;

    if (!mongoose.isValidObjectId(saloonId)) {
        throw new ApiError(400, "Invalid saloon id");
    }

    const saloon = await Saloon.findOne({
        _id: saloonId,
        owner_id: getOwnerId(req),
    });

    if (!saloon) {
        throw new ApiError(404, "Saloon not found for this owner");
    }

    const nextImageUrl = req.body?.imageUrl ?? req.body?.image_url;
    const nextImageKey = req.body?.imageKey ?? req.body?.image_key;

    if (nextImageUrl === undefined && nextImageKey === undefined) {
        throw new ApiError(400, "At least one saloon field is required");
    }

    if (nextImageUrl !== undefined) {
        saloon.imageUrl = String(nextImageUrl || "").trim() || null;
    }

    if (nextImageKey !== undefined) {
        saloon.imageKey = String(nextImageKey || "").trim() || null;
    }

    await saloon.save();

    return res.status(200).json(
        new ApiResponse(200, {
            saloon,
        }, "Saloon updated successfully")
    );
});

const addServiceToSaloon = asyncHandler(async (req, res) => {
    const { saloonId } = req.params;
    const { name, description, price, duration } = req.body;
    const isAvailable = req.body?.isAvailable ?? req.body?.is_available;

    if (!mongoose.isValidObjectId(saloonId)) {
        throw new ApiError(400, "Invalid saloon id");
    }

    if (!name || !description || price === undefined || duration === undefined) {
        throw new ApiError(400, "name, description, price and duration are required");
    }

    const saloon = await Saloon.findOne({
        _id: saloonId,
        owner_id: getOwnerId(req),
    });

    if (!saloon) {
        throw new ApiError(404, "Saloon not found for this owner");
    }

    const parsedPrice = Number(price);
    const parsedDuration = Number(duration);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        throw new ApiError(400, "price must be a valid non-negative number");
    }

    if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
        throw new ApiError(400, "duration must be a positive number");
    }

    const existingService = await Service.findOne({
        saloon_id: saloonId,
        name: String(name).trim(),
    });

    if (existingService) {
        throw new ApiError(409, "A service with this name already exists in the saloon");
    }

    const service = await Service.create({
        name: String(name).trim(),
        description: String(description).trim(),
        price: parsedPrice,
        duration: parsedDuration,
        is_available: typeof isAvailable === "boolean" ? isAvailable : true,
        saloon_id: saloonId,
    });

    return res.status(201).json(
        new ApiResponse(201, {
            service,
            saloon,
        }, "Service added successfully")
    );
});

const updateServiceInSaloon = asyncHandler(async (req, res) => {
    const { saloonId, serviceId } = req.params;

    if (!mongoose.isValidObjectId(saloonId) || !mongoose.isValidObjectId(serviceId)) {
        throw new ApiError(400, "Invalid saloon id or service id");
    }

    const saloon = await Saloon.findOne({
        _id: saloonId,
        owner_id: getOwnerId(req),
    });

    if (!saloon) {
        throw new ApiError(404, "Saloon not found for this owner");
    }

    const service = await Service.findOne({
        _id: serviceId,
        saloon_id: saloonId,
    });

    if (!service) {
        throw new ApiError(404, "Service not found in this saloon");
    }

    const nextPrice = req.body?.price;

    if (nextPrice === undefined) {
        throw new ApiError(400, "price is required");
    }

    const parsedPrice = Number(nextPrice);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        throw new ApiError(400, "price must be a valid non-negative number");
    }

    service.price = parsedPrice;
    await service.save();

    return res.status(200).json(
        new ApiResponse(200, {
            service,
            saloon,
        }, "Service price updated successfully")
    );
});

const assignBarberToSaloon = asyncHandler(async (req, res) => {
    const { saloonId, barberId } = req.params;

    if (!mongoose.isValidObjectId(saloonId) || !mongoose.isValidObjectId(barberId)) {
        throw new ApiError(400, "Invalid saloon id or barber id");
    }

    const ownerId = getOwnerId(req);
    const saloon = await Saloon.findOne({
        _id: saloonId,
        owner_id: ownerId,
    });

    if (!saloon) {
        throw new ApiError(404, "Saloon not found for this owner");
    }

    const barber = await Barber.findById(barberId);

    if (!barber) {
        throw new ApiError(404, "Barber not found");
    }

    if (barber.saloon_id && String(barber.saloon_id) !== saloonId) {
        throw new ApiError(
            409,
            "Barber is already assigned to another saloon. Remove the current assignment first"
        );
    }

    barber.saloon_id = saloon._id;

    if (typeof req.body?.is_on_duty === "boolean") {
        barber.is_on_duty = req.body.is_on_duty;
    }

    if (typeof req.body?.isOnDuty === "boolean") {
        barber.is_on_duty = req.body.isOnDuty;
    }

    await barber.save();

    return res.status(200).json(
        new ApiResponse(200, {
            barber: sanitizeUser(barber),
            saloon,
        }, "Barber assigned to saloon successfully")
    );
});

const updateAssignedBarberInSaloon = asyncHandler(async (req, res) => {
    const { saloonId, barberId } = req.params;

    if (!mongoose.isValidObjectId(saloonId) || !mongoose.isValidObjectId(barberId)) {
        throw new ApiError(400, "Invalid saloon id or barber id");
    }

    const saloon = await Saloon.findOne({
        _id: saloonId,
        owner_id: getOwnerId(req),
    });

    if (!saloon) {
        throw new ApiError(404, "Saloon not found for this owner");
    }

    const barber = await Barber.findById(barberId);

    if (!barber || String(barber.saloon_id || "") !== saloonId) {
        throw new ApiError(404, "Assigned barber not found in this saloon");
    }

    const hasIsOnDuty =
        typeof req.body?.is_on_duty === "boolean" || typeof req.body?.isOnDuty === "boolean";

    if (!hasIsOnDuty) {
        throw new ApiError(400, "At least one updatable field is required");
    }

    if (typeof req.body?.is_on_duty === "boolean") {
        barber.is_on_duty = req.body.is_on_duty;
    }

    if (typeof req.body?.isOnDuty === "boolean") {
        barber.is_on_duty = req.body.isOnDuty;
    }

    await barber.save();

    return res.status(200).json(
        new ApiResponse(200, {
            barber: sanitizeUser(barber),
            saloon,
        }, "Barber status updated successfully")
    );
});

const unassignBarberFromSaloon = asyncHandler(async (req, res) => {
    const { saloonId, barberId } = req.params;

    if (!mongoose.isValidObjectId(saloonId) || !mongoose.isValidObjectId(barberId)) {
        throw new ApiError(400, "Invalid saloon id or barber id");
    }

    const saloon = await Saloon.findOne({
        _id: saloonId,
        owner_id: getOwnerId(req),
    });

    if (!saloon) {
        throw new ApiError(404, "Saloon not found for this owner");
    }

    const barber = await Barber.findById(barberId);

    if (!barber || String(barber.saloon_id || "") !== saloonId) {
        throw new ApiError(404, "Assigned barber not found in this saloon");
    }

    barber.saloon_id = null;
    barber.is_on_duty = false;
    await barber.save();

    return res.status(200).json(
        new ApiResponse(200, {
            barber: sanitizeUser(barber),
            saloon,
        }, "Barber removed from saloon successfully")
    );
});

const getOwnerBookingsAndDailyEarnings = asyncHandler(async (req, res) => {
    const ownerId = getOwnerId(req);

    if (!ownerId) {
        throw new ApiError(401, "Unauthorized owner request");
    }

    const saloons = await Saloon.find({ owner_id: ownerId })
        .select("_id name location contact")
        .lean();

    if (!saloons.length) {
        return res.status(200).json(
            new ApiResponse(200, {
                bookings: [],
                dailyEarnings: [],
                totals: {
                    bookingCount: 0,
                    completedBookingCount: 0,
                    totalEarnings: 0,
                },
            }, "No saloons found for this owner")
        );
    }

    const saloonIds = saloons.map((saloon) => saloon._id);
    const saloonMap = new Map(saloons.map((saloon) => [String(saloon._id), saloon]));

    const batchWindows = await BatchWindow.find({
        saloon_id: { $in: saloonIds },
    })
        .select("_id saloon_id date start_time end_time status")
        .lean();

    if (!batchWindows.length) {
        return res.status(200).json(
            new ApiResponse(200, {
                bookings: [],
                dailyEarnings: [],
                totals: {
                    bookingCount: 0,
                    completedBookingCount: 0,
                    totalEarnings: 0,
                },
            }, "No bookings found for this owner")
        );
    }

    const batchWindowIds = batchWindows.map((batchWindow) => batchWindow._id);
    const batchWindowMap = new Map(
        batchWindows.map((batchWindow) => [String(batchWindow._id), batchWindow])
    );

    const bookings = await Booking.find({
        batch_window_id: { $in: batchWindowIds },
    })
        .populate("customer_id", "name email phone")
        .populate("barber_id", "name email phone")
        .sort({ booked_at: -1, createdAt: -1 })
        .lean();

    const dailyEarningsMap = new Map();
    let totalEarnings = 0;
    let completedBookingCount = 0;

    const formattedBookings = bookings.map((booking) => {
        const batchWindow = batchWindowMap.get(String(booking.batch_window_id));
        const saloon = batchWindow
            ? saloonMap.get(String(batchWindow.saloon_id))
            : null;
        const amount = getBookingAmount(booking);

        if (booking.status === "completed") {
            const earningsDate = new Date(booking.booked_at || booking.createdAt)
                .toISOString()
                .split("T")[0];
            const currentDay = dailyEarningsMap.get(earningsDate) || {
                date: earningsDate,
                earnings: 0,
                completedBookings: 0,
            };

            currentDay.earnings += amount;
            currentDay.completedBookings += 1;

            dailyEarningsMap.set(earningsDate, currentDay);
            totalEarnings += amount;
            completedBookingCount += 1;
        }

        return {
            ...booking,
            amount,
            saloon,
            batchWindow,
        };
    });

    return res.status(200).json(
        new ApiResponse(200, {
            bookings: formattedBookings,
            dailyEarnings: Array.from(dailyEarningsMap.values()).sort((a, b) =>
                b.date.localeCompare(a.date)
            ),
            totals: {
                bookingCount: formattedBookings.length,
                completedBookingCount,
                totalEarnings,
            },
        }, "Owner bookings fetched successfully")
    );
});

export const registerOwner = ownerControllers.register;
export const loginOwner = ownerControllers.login;
export const refreshOwnerAccessToken = ownerControllers.refreshAccessToken;
export const logoutOwner = ownerControllers.logout;
export const getCurrentOwner = ownerControllers.getCurrentUser;
export {
    createSaloon,
    updateSaloonDetails,
    addServiceToSaloon,
    updateServiceInSaloon,
    assignBarberToSaloon,
    updateAssignedBarberInSaloon,
    unassignBarberFromSaloon,
    getOwnerBookingsAndDailyEarnings,
    getOwnerOverview,
};
