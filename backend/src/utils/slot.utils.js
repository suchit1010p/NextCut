import { BatchWindow } from "../models/batch_window.model.js";

export const getStartOfDay = (date) => {
    const nextDate = new Date(date);
    nextDate.setHours(0, 0, 0, 0);
    return nextDate;
};

export const parseOpeningHours = (openingHours) => {
    if (typeof openingHours === "string") {
        try {
            return JSON.parse(openingHours);
        } catch (error) {
            return null;
        }
    }
    return openingHours;
};

export const ensureActiveSlotsForSaloons = async (saloons) => {
    if (!saloons || !saloons.length) return [];

    const currentDate = new Date();
    const saloonIds = saloons.map(s => s._id);

    // Find all valid slots
    const validSlots = await BatchWindow.find({
        saloon_id: { $in: saloonIds },
        end_time: { $gte: currentDate },
    }).lean();

    const slotsBySaloonId = new Map();
    validSlots.forEach(slot => {
        const sId = String(slot.saloon_id);
        if (!slotsBySaloonId.has(sId)) {
            slotsBySaloonId.set(sId, []);
        }
        slotsBySaloonId.get(sId).push(slot);
    });

    const createdSlots = [];

    for (const saloon of saloons) {
        const saloonIdStr = String(saloon._id);
        const existingSlots = slotsBySaloonId.get(saloonIdStr) || [];

        // If no active slots exist for this saloon, create a default one
        if (existingSlots.length === 0) {
            let openTime = "09:00";
            let closeTime = "21:00";

            const parsedOH = parseOpeningHours(saloon.openingHours);
            if (parsedOH && typeof parsedOH === "object") {
                if (parsedOH.open) openTime = parsedOH.open;
                if (parsedOH.close) closeTime = parsedOH.close;
            }

            const [openH, openM] = openTime.split(":").map(Number);
            const [closeH, closeM] = closeTime.split(":").map(Number);

            const start_time = new Date(currentDate);
            start_time.setHours(openH, openM, 0, 0);

            const end_time = new Date(currentDate);
            end_time.setHours(closeH, closeM, 0, 0);

            if (end_time <= currentDate) {
                start_time.setDate(start_time.getDate() + 1);
                end_time.setDate(end_time.getDate() + 1);
            }

            const total_capacity_minutes = Math.max(0, (end_time.getTime() - start_time.getTime()) / 60000);

            // Double check to prevent race condition/duplicate creation
            let slot = await BatchWindow.findOne({
                saloon_id: saloon._id,
                start_time,
                end_time,
            }).lean();

            if (!slot) {
                slot = await BatchWindow.create({
                    saloon_id: saloon._id,
                    date: getStartOfDay(start_time),
                    start_time,
                    end_time,
                    total_capacity_minutes,
                    status: "open",
                });
                slot = slot.toObject ? slot.toObject() : slot;
            }

            createdSlots.push(slot);
        }
    }

    return createdSlots;
};
