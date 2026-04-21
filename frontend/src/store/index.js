import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import barberReducer from "./slices/barberSlice";
import customerReducer from "./slices/customerSlice";
import ownerReducer from "./slices/ownerSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    customer: customerReducer,
    owner: ownerReducer,
    barber: barberReducer,
  },
});
