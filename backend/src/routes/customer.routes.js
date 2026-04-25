import { Router } from "express";
import {
    createPaidBookingAndAddToQueue,
    getBarbersForSelectedSaloon,
    getCurrentCustomer,
    getCustomersPresentInBatchWindow,
    getSaloonDetailsForCustomer,
    getSaloonsForCustomers,
    loginCustomer,
    logoutCustomer,
    refreshCustomerAccessToken,
    registerCustomer,
    getBookingLiveStatus,
    getMyBookings
} from "../controllers/customer.controller.js";
import { verifyCustomerJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerCustomer);
router.post("/login", loginCustomer);
router.post("/refresh-token", refreshCustomerAccessToken);
router.post("/logout", verifyCustomerJWT, logoutCustomer);
router.get("/me", verifyCustomerJWT, getCurrentCustomer);
router.get("/saloons", getSaloonsForCustomers);
router.get("/saloons/:saloonId/barbers", getBarbersForSelectedSaloon);
router.get("/saloons/:saloonId", getSaloonDetailsForCustomer);
router.get("/batch-windows/:batchWindowId/customers", getCustomersPresentInBatchWindow);
router.post("/bookings", verifyCustomerJWT, createPaidBookingAndAddToQueue);
router.get("/bookings", verifyCustomerJWT, getMyBookings);
router.get("/bookings/:bookingId/live", verifyCustomerJWT, getBookingLiveStatus);


export default router;
