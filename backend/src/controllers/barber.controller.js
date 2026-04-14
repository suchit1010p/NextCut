import { createAuthControllers } from "./auth.controller.factory.js";
import { Barber } from "../models/barber.model.js";

const barberControllers = createAuthControllers({
    Model: Barber,
    accountType: "barber",
    registrationRequiredFields: ["name", "email", "phone", "password"],
    buildRegistrationPayload: (body) => ({
        name: body?.name,
        email: body?.email,
        phone: body?.phone,
        password: body?.password,
        saloon_id: body?.saloon_id || body?.saloonId,
        is_on_duty: body?.is_on_duty ?? body?.isOnDuty ?? false,
    }),
});

export const registerBarber = barberControllers.register;
export const loginBarber = barberControllers.login;
export const refreshBarberAccessToken = barberControllers.refreshAccessToken;
export const logoutBarber = barberControllers.logout;
export const getCurrentBarber = barberControllers.getCurrentUser;
