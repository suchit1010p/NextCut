import { Router } from "express";
import {
    createPaidBookingAndAddToQueue,
    getBarbersForSelectedSaloon,
    getCurrentCustomer,
    getCustomersPresentInBatchWindow,
    getSaloonDetailsForCustomer,
    getSaloonsForCustomers,
    getRecommendedSaloons,
    loginCustomer,
    logoutCustomer,
    refreshCustomerAccessToken,
    registerCustomer,
    getBookingLiveStatus,
    getMyBookings,
    rateServices,
    cancelBooking,
    changeCustomerPassword
} from "../controllers/customer.controller.js";
import { verifyCustomerJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerCustomer);
router.post("/login", loginCustomer);
router.post("/refresh-token", refreshCustomerAccessToken);
router.post("/logout", verifyCustomerJWT, logoutCustomer);
router.get("/me", verifyCustomerJWT, getCurrentCustomer);
router.get("/recommendations", verifyCustomerJWT, getRecommendedSaloons);
router.get("/saloons", getSaloonsForCustomers);
router.get("/saloons/:saloonId/barbers", getBarbersForSelectedSaloon);
router.get("/saloons/:saloonId", getSaloonDetailsForCustomer);
router.get("/batch-windows/:batchWindowId/customers", getCustomersPresentInBatchWindow);
router.post("/bookings", verifyCustomerJWT, createPaidBookingAndAddToQueue);
router.get("/bookings", verifyCustomerJWT, getMyBookings);
router.get("/bookings/:bookingId/live", verifyCustomerJWT, getBookingLiveStatus);
router.post("/bookings/:bookingId/rate", verifyCustomerJWT, rateServices);
router.post("/bookings/:bookingId/cancel", verifyCustomerJWT, cancelBooking);
router.patch("/me/password", verifyCustomerJWT, changeCustomerPassword);


export default router;
