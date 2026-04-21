import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient from "../api/client";
import { extractData, getErrorMessage } from "../api/helpers";

export const updateBookingStatus = createAsyncThunk(
  "barber/updateBookingStatus",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(
        `/barbers/bookings/${payload.bookingId}/status`,
        {
          status: payload.status,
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

const barberSlice = createSlice({
  name: "barber",
  initialState: {
    status: "idle",
    error: null,
    message: null,
    updatedBooking: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(updateBookingStatus.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(updateBookingStatus.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.updatedBooking = action.payload.booking ?? null;
        state.message = action.payload.message;
      })
      .addCase(updateBookingStatus.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      });
  },
});

export const selectBarber = (state) => state.barber;
export default barberSlice.reducer;
