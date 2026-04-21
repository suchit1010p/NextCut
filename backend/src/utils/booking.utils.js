import { Booking } from "../models/booking.model.js";

export const ACTIVE_QUEUE_BOOKING_STATUSES = ["scheduled", "in_progress"];

export const buildActiveQueueFilter = ({ batchWindowId, barberId }) => {
    const filter = {
        payment_status: "paid",
        status: { $in: ACTIVE_QUEUE_BOOKING_STATUSES },
    };

    if (batchWindowId) {
        filter.batch_window_id = batchWindowId;
    }

    if (barberId) {
        filter.barber_id = barberId;
    }

    return filter;
};

export const getNextQueuePosition = async ({ batchWindowId, barberId }) => {
    const lastQueuedBooking = await Booking.findOne(
        buildActiveQueueFilter({ batchWindowId, barberId })
    )
        .sort({ queue_position: -1, booked_at: -1, createdAt: -1 })
        .select("queue_position")
        .lean();

    return (lastQueuedBooking?.queue_position || 0) + 1;
};

export const normalizeQueuePositions = async ({ batchWindowId, barberId }) => {
    const queuedBookings = await Booking.find(
        buildActiveQueueFilter({ batchWindowId, barberId })
    ).sort({ queue_position: 1, booked_at: 1, createdAt: 1 });

    for (let index = 0; index < queuedBookings.length; index += 1) {
        const expectedQueuePosition = index + 1;
        const queuedBooking = queuedBookings[index];

        if (queuedBooking.queue_position === expectedQueuePosition) {
            continue;
        }

        queuedBooking.queue_position = expectedQueuePosition;
        await queuedBooking.save();
    }

    return queuedBookings;
};
