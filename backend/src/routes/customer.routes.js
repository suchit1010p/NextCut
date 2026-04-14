import { Router } from "express";
import {
    getCurrentCustomer,
    loginCustomer,
    logoutCustomer,
    refreshCustomerAccessToken,
    registerCustomer,
} from "../controllers/customer.controller.js";
import { verifyCustomerJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", registerCustomer);
router.post("/login", loginCustomer);
router.post("/refresh-token", refreshCustomerAccessToken);
router.post("/logout", verifyCustomerJWT, logoutCustomer);
router.get("/me", verifyCustomerJWT, getCurrentCustomer);

export default router;
