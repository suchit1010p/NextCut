import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient from "../api/client";
import { extractData, getErrorMessage, toNumberOrUndefined } from "../api/helpers";

export const fetchOwnerBookings = createAsyncThunk(
  "owner/fetchOwnerBookings",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get("/owners/bookings");
      return {
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const createSaloon = createAsyncThunk(
  "owner/createSaloon",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await apiClient.post("/owners/saloons", {
        ...payload,
        batchDuration: toNumberOrUndefined(payload.batchDuration),
      });

      return {
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const addService = createAsyncThunk(
  "owner/addService",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(
        `/owners/saloons/${payload.saloonId}/services`,
        {
          name: payload.name,
          description: payload.description,
          price: toNumberOrUndefined(payload.price),
          duration: toNumberOrUndefined(payload.duration),
          isAvailable: payload.isAvailable,
        }
      );

      return {
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const assignBarber = createAsyncThunk(
  "owner/assignBarber",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(
        `/owners/saloons/${payload.saloonId}/barbers/${payload.barberId}/assign`,
        {
          isOnDuty: payload.isOnDuty,
        }
      );

      return {
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const ownerSlice = createSlice({
  name: "owner",
  initialState: {
    status: "idle",
    error: null,
    message: null,
    bookings: [],
    dailyEarnings: [],
    totals: null,
    createdSaloon: null,
    createdService: null,
    assignedBarber: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOwnerBookings.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchOwnerBookings.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.bookings = action.payload.bookings ?? [];
        state.dailyEarnings = action.payload.dailyEarnings ?? [];
        state.totals = action.payload.totals ?? null;
        state.message = action.payload.message;
      })
      .addCase(fetchOwnerBookings.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(createSaloon.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(createSaloon.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.createdSaloon = action.payload.saloon ?? null;
        state.message = action.payload.message;
      })
      .addCase(createSaloon.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(addService.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(addService.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.createdService = action.payload.service ?? null;
        state.createdSaloon = action.payload.saloon ?? state.createdSaloon;
        state.message = action.payload.message;
      })
      .addCase(addService.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(assignBarber.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(assignBarber.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.assignedBarber = action.payload.barber ?? null;
        state.createdSaloon = action.payload.saloon ?? state.createdSaloon;
        state.message = action.payload.message;
      })
      .addCase(assignBarber.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      });
  },
});

export const selectOwner = (state) => state.owner;
export default ownerSlice.reducer;
