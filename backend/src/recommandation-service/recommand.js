import mongoose from "mongoose";
import { BatchWindow } from "../models/batch_window.model.js";
import { Booking } from "../models/booking.model.js";
import { Service } from "../models/service.model.js";
import { Saloon } from "../models/saloon.model.js";
import { ensureActiveSlotsForSaloons } from "../utils/slot.utils.js";

const serviceProjection =
    "_id name description price duration is_available saloon_id sum_of_ratings total_ratings createdAt updatedAt";

const saloonProjection =
    "_id name location contact openingHours batchDuration imageUrl avgRating totalRatings createdAt updatedAt";

const normalizeServiceName = (name = "") => name.trim().toLowerCase();

const getServiceAverageRating = (service) => {
    const totalRatings = Number(service?.total_ratings || 0);

    if (!totalRatings) {
        return 0;
    }

    return Number(service?.sum_of_ratings || 0) / totalRatings;
};

const buildSlotSummariesBySaloon = async (saloonIds) => {
    if (!saloonIds.length) {
        return new Map();
    }

    const saloons = await Saloon.find({ _id: { $in: saloonIds } }).lean();
    await ensureActiveSlotsForSaloons(saloons);

    const currentDate = new Date();
    const slots = await BatchWindow.find({
        saloon_id: { $in: saloonIds },
        end_time: { $gte: currentDate },
    })
        .sort({ start_time: 1, createdAt: 1 })
        .lean();

    const slotBySaloonId = new Map();

    slots.forEach((slot) => {
        const saloonId = String(slot.saloon_id);

        if (slotBySaloonId.has(saloonId)) {
            return;
        }

        const startTime = new Date(slot.start_time);
        const endTime = new Date(slot.end_time);
        const bookedMinutes = Number(slot.booked_minutes || 0);
        const totalCapacityMinutes = Number(slot.total_capacity_minutes || 0);

        slotBySaloonId.set(saloonId, {
            _id: slot._id,
            status: slot.status,
            date: slot.date,
            start_time: slot.start_time,
            end_time: slot.end_time,
            total_capacity_minutes: totalCapacityMinutes,
            booked_minutes: bookedMinutes,
            available_minutes: Math.max(0, totalCapacityMinutes - bookedMinutes),
            timing_state: currentDate >= startTime && currentDate <= endTime ? "active" : "upcoming",
        });
    });

    return slotBySaloonId;
};

const rankServiceForSaloon = ({ service, preferredCount, slotSummary }) => {
    const saloon = service.saloon_id;
    const saloonRating = Number(saloon?.avgRating || 0);
    const serviceRating = getServiceAverageRating(service);
    const saloonRatingVolume = Math.log10(Number(saloon?.totalRatings || 0) + 1);
    const serviceRatingVolume = Math.log10(Number(service?.total_ratings || 0) + 1);
    const slotBoost = slotSummary?.available_minutes > 0 ? 0.75 : 0;
    const activeSlotBoost = slotSummary?.timing_state === "active" ? 0.25 : 0;

    return Number((
        preferredCount * 2 +
        saloonRating * 1.5 +
        serviceRating +
        saloonRatingVolume +
        serviceRatingVolume +
        slotBoost +
        activeSlotBoost
    ).toFixed(2));
};

const getCustomerServicePreferences = async ({ customerId, limit }) => {
    const bookings = await Booking.find({
        customer_id: new mongoose.Types.ObjectId(String(customerId)),
        payment_status: "paid",
        status: { $ne: "cancelled" },
    })
        .populate("service_ids", serviceProjection)
        .populate("service_id", serviceProjection)
        .sort({ booked_at: -1, createdAt: -1 })
        .lean();

    const preferencesByName = new Map();

    bookings.forEach((booking) => {
        const services = booking.service_ids?.length
            ? booking.service_ids
            : booking.service_id
                ? [booking.service_id]
                : [];

        services.forEach((service) => {
            const normalizedName = normalizeServiceName(service?.name);

            if (!normalizedName) {
                return;
            }

            const existing = preferencesByName.get(normalizedName) || {
                name: service.name,
                normalizedName,
                timesBooked: 0,
                lastBookedAt: booking.booked_at || booking.createdAt,
                serviceIds: new Set(),
            };

            existing.timesBooked += 1;
            existing.serviceIds.add(String(service._id));

            const bookingDate = new Date(booking.booked_at || booking.createdAt || 0);
            const lastBookingDate = new Date(existing.lastBookedAt || 0);

            if (bookingDate > lastBookingDate) {
                existing.lastBookedAt = booking.booked_at || booking.createdAt;
            }

            preferencesByName.set(normalizedName, existing);
        });
    });

    return [...preferencesByName.values()]
        .sort((a, b) => {
            if (b.timesBooked !== a.timesBooked) {
                return b.timesBooked - a.timesBooked;
            }

            return new Date(b.lastBookedAt || 0) - new Date(a.lastBookedAt || 0);
        })
        .slice(0, limit)
        .map((preference) => ({
            ...preference,
            serviceIds: [...preference.serviceIds],
        }));
};

const getPopularServicePreferences = async ({ limit }) => {
    const services = await Service.find({ is_available: true })
        .select(serviceProjection)
        .sort({ total_ratings: -1, sum_of_ratings: -1, createdAt: -1 })
        .limit(limit * 4)
        .lean();

    const preferencesByName = new Map();

    services.forEach((service) => {
        const normalizedName = normalizeServiceName(service.name);

        if (!normalizedName || preferencesByName.has(normalizedName)) {
            return;
        }

        preferencesByName.set(normalizedName, {
            name: service.name,
            normalizedName,
            timesBooked: 0,
            lastBookedAt: null,
            serviceIds: [String(service._id)],
        });
    });

    return [...preferencesByName.values()].slice(0, limit);
};

export const buildSaloonRecommendationsForCustomer = async ({
    customerId,
    limit = 5,
    alternativesLimit = 2,
}) => {
    const normalizedLimit = Math.min(Math.max(Number(limit) || 5, 1), 10);
    const normalizedAlternativesLimit = Math.min(Math.max(Number(alternativesLimit) || 2, 0), 5);

    let preferences = await getCustomerServicePreferences({
        customerId,
        limit: normalizedLimit,
    });

    const usedFallback = preferences.length === 0;

    if (usedFallback) {
        preferences = await getPopularServicePreferences({ limit: normalizedLimit });
    }

    if (!preferences.length) {
        return {
            recommendations: [],
            basedOn: {
                strategy: "none",
                uniqueServices: 0,
            },
        };
    }

    const serviceNames = preferences.map((preference) => preference.name);
    const nameRegexes = serviceNames.map((name) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"));

    const candidateServices = await Service.find({
        name: { $in: nameRegexes },
        is_available: true,
    })
        .select(serviceProjection)
        .populate("saloon_id", saloonProjection)
        .lean();

    const saloonIds = [
        ...new Set(
            candidateServices
                .map((service) => service.saloon_id?._id)
                .filter(Boolean)
                .map(String)
        ),
    ];

    const slotBySaloonId = await buildSlotSummariesBySaloon(saloonIds);

    const recommendations = preferences
        .map((preference) => {
            const matches = candidateServices
                .filter((service) => normalizeServiceName(service.name) === preference.normalizedName && service.saloon_id)
                .map((service) => {
                    const saloonId = String(service.saloon_id._id);
                    const slotSummary = slotBySaloonId.get(saloonId) || null;
                    const score = rankServiceForSaloon({
                        service,
                        preferredCount: preference.timesBooked || 1,
                        slotSummary,
                    });

                    return {
                        service,
                        saloon: service.saloon_id,
                        slotSummary,
                        score,
                    };
                })
                .sort((a, b) => b.score - a.score);

            const bestMatch = matches[0];

            if (!bestMatch) {
                return null;
            }

            return {
                service: {
                    name: preference.name,
                    timesBooked: preference.timesBooked,
                    lastBookedAt: preference.lastBookedAt,
                },
                bestSaloon: bestMatch.saloon,
                matchingService: {
                    _id: bestMatch.service._id,
                    name: bestMatch.service.name,
                    description: bestMatch.service.description,
                    price: bestMatch.service.price,
                    duration: bestMatch.service.duration,
                    averageRating: getServiceAverageRating(bestMatch.service),
                    totalRatings: bestMatch.service.total_ratings,
                },
                slotSummary: bestMatch.slotSummary,
                score: bestMatch.score,
                reason: preference.timesBooked
                    ? `Recommended because you booked ${preference.name} ${preference.timesBooked} time${preference.timesBooked === 1 ? "" : "s"}.`
                    : `Recommended because ${preference.name} is a highly rated available service.`,
                alternatives: matches.slice(1, normalizedAlternativesLimit + 1).map((match) => ({
                    saloon: match.saloon,
                    matchingService: {
                        _id: match.service._id,
                        name: match.service.name,
                        price: match.service.price,
                        duration: match.service.duration,
                        averageRating: getServiceAverageRating(match.service),
                        totalRatings: match.service.total_ratings,
                    },
                    slotSummary: match.slotSummary,
                    score: match.score,
                })),
            };
        })
        .filter(Boolean);

    return {
        recommendations,
        basedOn: {
            strategy: usedFallback ? "popular-services" : "customer-booking-history",
            uniqueServices: preferences.length,
        },
    };
};
