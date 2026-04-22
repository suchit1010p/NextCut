import { Router } from "express";
import {
    createBarberSlot,
    deleteBarberSlot,
    getBarberDashboard,
    getBarberBookings,
    getCurrentBarber,
    loginBarber,
    logoutBarber,
    refreshBarberAccessToken,
    registerBarber,
    updateBarberSlot,
    updateCurrentBookedCustomerStatus,
} from "../controllers/barber.controller.js";
import { verifyBarberJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerBarber);
router.post("/login", loginBarber);
router.post("/refresh-token", refreshBarberAccessToken);
router.post("/logout", verifyBarberJWT, logoutBarber);
router.get("/me", verifyBarberJWT, getCurrentBarber);
router.get("/dashboard", verifyBarberJWT, getBarberDashboard);
router.post("/slots", verifyBarberJWT, createBarberSlot);
router.get("/bookings", verifyBarberJWT, getBarberBookings);
router.patch("/slots/:slotId", verifyBarberJWT, updateBarberSlot);
router.delete("/slots/:slotId", verifyBarberJWT, deleteBarberSlot);
router.patch("/bookings/:bookingId/status", verifyBarberJWT, updateCurrentBookedCustomerStatus);

export default router;
