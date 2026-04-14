import { createAuthControllers } from "./auth.controller.factory.js";
import { Customer } from "../models/customer.model.js";

const customerControllers = createAuthControllers({
    Model: Customer,
    accountType: "customer",
    registrationRequiredFields: ["name", "email", "phone", "password"],
    buildRegistrationPayload: (body) => ({
        name: body?.name,
        email: body?.email,
        phone: body?.phone,
        password: body?.password,
    }),
});

export const registerCustomer = customerControllers.register;
export const loginCustomer = customerControllers.login;
export const refreshCustomerAccessToken = customerControllers.refreshAccessToken;
export const logoutCustomer = customerControllers.logout;
export const getCurrentCustomer = customerControllers.getCurrentUser;
