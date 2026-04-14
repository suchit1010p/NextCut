import { createAuthControllers } from "./auth.controller.factory.js";
import { Owner } from "../models/owner.model.js";
import { Saloon } from "../models/saloon.model.js";
import { Service } from "../models/service.model.js";
import { Barber } from "../models/barber.model.js";
import { sanitizeUser } from "../utils/auth.utils.js";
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

const createSaloon = async (req, res) => {
    try {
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
            return res.status(400).json({
                success: false,
                message: "name, location, contact, openingHours and batchDuration are required",
            });
        }

        const parsedOpeningHours = parseOpeningHours(openingHours);
        const parsedBatchDuration = Number(batchDuration);

        if (!parsedOpeningHours || typeof parsedOpeningHours !== "object") {
            return res.status(400).json({
                success: false,
                message: "openingHours must be a valid object or JSON string",
            });
        }

        if (!Number.isFinite(parsedBatchDuration) || parsedBatchDuration <= 0) {
            return res.status(400).json({
                success: false,
                message: "batchDuration must be a positive number",
            });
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

        return res.status(201).json({
            success: true,
            message: "Saloon created successfully",
            data: {
                saloon,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to create saloon",
            error: error.message,
        });
    }
};

const addServiceToSaloon = async (req, res) => {
    try {
        const { saloonId } = req.params;
        const { name, description, price, duration } = req.body;
        const isAvailable = req.body?.isAvailable ?? req.body?.is_available;

        if (!mongoose.isValidObjectId(saloonId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid saloon id",
            });
        }

        if (!name || !description || price === undefined || duration === undefined) {
            return res.status(400).json({
                success: false,
                message: "name, description, price and duration are required",
            });
        }

        const saloon = await Saloon.findOne({
            _id: saloonId,
            owner_id: getOwnerId(req),
        });

        if (!saloon) {
            return res.status(404).json({
                success: false,
                message: "Saloon not found for this owner",
            });
        }

        const parsedPrice = Number(price);
        const parsedDuration = Number(duration);

        if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "price must be a valid non-negative number",
            });
        }

        if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
            return res.status(400).json({
                success: false,
                message: "duration must be a positive number",
            });
        }

        const existingService = await Service.findOne({
            saloon_id: saloonId,
            name: String(name).trim(),
        });

        if (existingService) {
            return res.status(409).json({
                success: false,
                message: "A service with this name already exists in the saloon",
            });
        }

        const service = await Service.create({
            name: String(name).trim(),
            description: String(description).trim(),
            price: parsedPrice,
            duration: parsedDuration,
            is_available: typeof isAvailable === "boolean" ? isAvailable : true,
            saloon_id: saloonId,
        });

        return res.status(201).json({
            success: true,
            message: "Service added successfully",
            data: {
                service,
                saloon,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to add service",
            error: error.message,
        });
    }
};

const assignBarberToSaloon = async (req, res) => {
    try {
        const { saloonId, barberId } = req.params;

        if (!mongoose.isValidObjectId(saloonId) || !mongoose.isValidObjectId(barberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid saloon id or barber id",
            });
        }

        const ownerId = getOwnerId(req);
        const saloon = await Saloon.findOne({
            _id: saloonId,
            owner_id: ownerId,
        });

        if (!saloon) {
            return res.status(404).json({
                success: false,
                message: "Saloon not found for this owner",
            });
        }

        const barber = await Barber.findById(barberId);

        if (!barber) {
            return res.status(404).json({
                success: false,
                message: "Barber not found",
            });
        }

        if (barber.saloon_id && String(barber.saloon_id) !== saloonId) {
            const currentSaloon = await Saloon.findById(barber.saloon_id);

            if (currentSaloon && String(currentSaloon.owner_id) !== ownerId) {
                return res.status(403).json({
                    success: false,
                    message: "Barber is already assigned to another owner's saloon",
                });
            }
        }

        barber.saloon_id = saloon._id;

        if (typeof req.body?.is_on_duty === "boolean") {
            barber.is_on_duty = req.body.is_on_duty;
        }

        if (typeof req.body?.isOnDuty === "boolean") {
            barber.is_on_duty = req.body.isOnDuty;
        }

        await barber.save();

        return res.status(200).json({
            success: true,
            message: "Barber assigned to saloon successfully",
            data: {
                barber: sanitizeUser(barber),
                saloon,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to assign barber to saloon",
            error: error.message,
        });
    }
};

export const registerOwner = ownerControllers.register;
export const loginOwner = ownerControllers.login;
export const refreshOwnerAccessToken = ownerControllers.refreshAccessToken;
export const logoutOwner = ownerControllers.logout;
export const getCurrentOwner = ownerControllers.getCurrentUser;
export { createSaloon, addServiceToSaloon, assignBarberToSaloon };
