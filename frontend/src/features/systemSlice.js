import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { systemApi } from '../api/systemApi.js';

export const fetchSystemSnapshot = createAsyncThunk(
  'system/fetchSnapshot',
  async (_, { rejectWithValue }) => {
    try {
      return await systemApi.getPlatformSnapshot();
    } catch (error) {
      return rejectWithValue(error);
    }
  }
);

const systemSlice = createSlice({
  name: 'system',
  initialState: {
    status: 'idle',
    health: null,
    readiness: null,
    info: null,
    error: null,
    lastFetchedAt: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSystemSnapshot.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchSystemSnapshot.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.health = action.payload.health;
        state.readiness = action.payload.readiness;
        state.info = action.payload.info;
        state.error = null;
        state.lastFetchedAt = new Date().toISOString();
      })
      .addCase(fetchSystemSnapshot.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || { message: 'Failed to inspect backend status' };
      });
  },
});

export default systemSlice.reducer;
