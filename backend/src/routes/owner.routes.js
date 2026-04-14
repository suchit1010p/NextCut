import { Router } from "express";
import {
    addServiceToSaloon,
    assignBarberToSaloon,
    createSaloon,
    getCurrentOwner,
    loginOwner,
    logoutOwner,
    refreshOwnerAccessToken,
    registerOwner,
} from "../controllers/owner.controller.js";
import { verifyOwnerJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerOwner);
router.post("/login", loginOwner);
router.post("/refresh-token", refreshOwnerAccessToken);
router.post("/logout", verifyOwnerJWT, logoutOwner);
router.get("/me", verifyOwnerJWT, getCurrentOwner);
router.post("/saloons", verifyOwnerJWT, createSaloon);
router.post("/saloons/:saloonId/services", verifyOwnerJWT, addServiceToSaloon);
router.patch("/saloons/:saloonId/barbers/:barberId/assign", verifyOwnerJWT, assignBarberToSaloon);

export default router;
