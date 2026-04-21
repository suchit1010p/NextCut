import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import apiClient, { getSession, setSession } from "../api/client";
import { extractData, getErrorMessage } from "../api/helpers";

const persistedSession = getSession();

const roleRouteMap = {
  customer: "customers",
  owner: "owners",
  barber: "barbers",
};

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async ({ role, payload }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/${roleRouteMap[role]}/register`, payload);
      const data = extractData(response);

      setSession({
        role,
        user: data?.user ?? null,
        accessToken: data?.accessToken ?? null,
        refreshToken: data?.refreshToken ?? null,
      });

      return {
        role,
        ...data,
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ role, payload }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/${roleRouteMap[role]}/login`, payload);
      const data = extractData(response);

      setSession({
        role,
        user: data?.user ?? null,
        accessToken: data?.accessToken ?? null,
        refreshToken: data?.refreshToken ?? null,
      });

      return {
        role,
        ...data,
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (role, { rejectWithValue }) => {
    try {
      const effectiveRole = role || getSession()?.role;

      if (!effectiveRole) {
        throw new Error("Please log in first to load the current user.");
      }

      const response = await apiClient.get(`/${roleRouteMap[effectiveRole]}/me`);
      const data = extractData(response);
      const session = getSession();

      setSession({
        ...(session ?? {}),
        role: effectiveRole,
        user: data?.user ?? null,
      });

      return {
        role: effectiveRole,
        ...data,
        message: response.data?.message,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (role, { rejectWithValue }) => {
    try {
      const effectiveRole = role || getSession()?.role;

      if (!effectiveRole) {
        setSession(null);
        return { role: null, message: "Session cleared locally" };
      }

      const response = await apiClient.post(`/${roleRouteMap[effectiveRole]}/logout`);
      setSession(null);

      return {
        role: effectiveRole,
        message: response.data?.message,
      };
    } catch (error) {
      setSession(null);
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    role: persistedSession?.role ?? null,
    user: persistedSession?.user ?? null,
    isAuthenticated: Boolean(persistedSession?.accessToken),
    status: "idle",
    error: null,
    message: null,
  },
  reducers: {
    clearAuthError(state) {
      state.error = null;
      state.message = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.role = action.payload.role;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.message = action.payload.message;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.message = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.role = action.payload.role;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.message = action.payload.message;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.role = action.payload.role;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.message = action.payload.message;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      .addCase(logoutUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(logoutUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.role = null;
        state.user = null;
        state.isAuthenticated = false;
        state.message = action.payload.message;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.status = "failed";
        state.role = null;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload;
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export const selectAuth = (state) => state.auth;
export default authSlice.reducer;
