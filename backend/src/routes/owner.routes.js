import { Router } from "express";
import {
    addServiceToSaloon,
    assignBarberToSaloon,
    createSaloon,
    getOwnerDashboard,
    getCurrentOwner,
    getOwnerBookingsAndDailyEarnings,
    getOwnerOverview,
    loginOwner,
    logoutOwner,
    refreshOwnerAccessToken,
    registerOwner,
    unassignBarberFromSaloon,
    updateAssignedBarberInSaloon,
    updateSaloonDetails,
    updateServiceInSaloon,
    deleteServiceFromSaloon,
} from "../controllers/owner.controller.js";

import { verifyOwnerJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerOwner);
router.post("/login", loginOwner);
router.post("/refresh-token", refreshOwnerAccessToken);
router.post("/logout", verifyOwnerJWT, logoutOwner);
router.get("/me", verifyOwnerJWT, getCurrentOwner);
router.get("/dashboard", verifyOwnerJWT, getOwnerDashboard);
router.get("/bookings", verifyOwnerJWT, getOwnerBookingsAndDailyEarnings);
router.get("/overview", verifyOwnerJWT, getOwnerOverview);
router.post("/saloons", verifyOwnerJWT, createSaloon);
router.patch("/saloons/:saloonId", verifyOwnerJWT, updateSaloonDetails);
router.post("/saloons/:saloonId/services", verifyOwnerJWT, addServiceToSaloon);
router.patch("/saloons/:saloonId/services/:serviceId", verifyOwnerJWT, updateServiceInSaloon);
router.delete("/saloons/:saloonId/services/:serviceId", verifyOwnerJWT, deleteServiceFromSaloon);
router.patch("/saloons/:saloonId/barbers/:barberId/assign", verifyOwnerJWT, assignBarberToSaloon);

router.patch("/saloons/:saloonId/barbers/:barberId", verifyOwnerJWT, updateAssignedBarberInSaloon);
router.delete("/saloons/:saloonId/barbers/:barberId", verifyOwnerJWT, unassignBarberFromSaloon);

export default router;
