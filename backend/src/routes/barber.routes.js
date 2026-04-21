import { Router } from "express";
import {
    getCurrentBarber,
    loginBarber,
    logoutBarber,
    refreshBarberAccessToken,
    registerBarber,
    updateCurrentBookedCustomerStatus,
} from "../controllers/barber.controller.js";
import { verifyBarberJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerBarber);
router.post("/login", loginBarber);
router.post("/refresh-token", refreshBarberAccessToken);
router.post("/logout", verifyBarberJWT, logoutBarber);
router.get("/me", verifyBarberJWT, getCurrentBarber);
router.patch("/bookings/:bookingId/status", verifyBarberJWT, updateCurrentBookedCustomerStatus);

export default router;
