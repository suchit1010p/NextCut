import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient from "../api/client";
import { extractData, getErrorMessage, toNumberOrUndefined } from "../api/helpers";

export const fetchSaloons = createAsyncThunk(
  "customer/fetchSaloons",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get("/customers/saloons");
      return {
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchSaloonDetails = createAsyncThunk(
  "customer/fetchSaloonDetails",
  async (saloonId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/customers/saloons/${saloonId}`);
      return {
        saloonId,
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchSaloonBarbers = createAsyncThunk(
  "customer/fetchSaloonBarbers",
  async (saloonId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/customers/saloons/${saloonId}/barbers`);
      return {
        saloonId,
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchBatchWindowCustomers = createAsyncThunk(
  "customer/fetchBatchWindowCustomers",
  async (batchWindowId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(
        `/customers/batch-windows/${batchWindowId}/customers`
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

export const createBooking = createAsyncThunk(
  "customer/createBooking",
  async (payload, { rejectWithValue }) => {
    try {
      const requestBody = {
        batchWindowId: payload.batchWindowId,
        barberId: payload.barberId,
        serviceId: payload.serviceId || undefined,
        estimatedTotalTime: toNumberOrUndefined(payload.estimatedTotalTime),
        amount: toNumberOrUndefined(payload.amount),
        paymentMethod: payload.paymentMethod,
        transactionReference: payload.transactionReference || undefined,
      };

      const response = await apiClient.post("/customers/bookings", requestBody);
      return {
        ...extractData(response),
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const customerSlice = createSlice({
  name: "customer",
  initialState: {
    status: "idle",
    error: null,
    message: null,
    saloons: [],
    selectedSaloon: null,
    barbersBySaloon: {},
    batchWindow: null,
    batchCustomers: [],
    batchTotals: null,
    latestBooking: null,
    latestPayment: null,
    latestQueue: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSaloons.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchSaloons.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.saloons = action.payload.saloons ?? [];
        state.message = action.payload.message;
      })
      .addCase(fetchSaloons.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(fetchSaloonDetails.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchSaloonDetails.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.selectedSaloon = {
          saloon: action.payload.saloon,
          services: action.payload.services ?? [],
        };
        state.message = action.payload.message;
      })
      .addCase(fetchSaloonDetails.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(fetchSaloonBarbers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.barbersBySaloon[action.payload.saloonId] = action.payload.barbers ?? [];
        state.message = action.payload.message;
      })
      .addCase(fetchSaloonBarbers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(fetchBatchWindowCustomers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchBatchWindowCustomers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.batchWindow = action.payload.batchWindow ?? null;
        state.batchCustomers = action.payload.customers ?? [];
        state.batchTotals = action.payload.totals ?? null;
        state.message = action.payload.message;
      })
      .addCase(fetchBatchWindowCustomers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(createBooking.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.latestBooking = action.payload.booking ?? null;
        state.latestPayment = action.payload.payment ?? null;
        state.latestQueue = action.payload.queue ?? null;
        state.message = action.payload.message;
      })
      .addCase(createBooking.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      });
  },
});

export const selectCustomer = (state) => state.customer;
export default customerSlice.reducer;
