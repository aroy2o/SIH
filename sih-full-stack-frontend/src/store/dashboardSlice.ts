import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { StationData } from "../types/dashboard";

interface DashboardState {
  stationName: string;
  stationData: StationData | null;
  loading: boolean;
  liveTime: string;
  liveDate: string;
  stats: {
    onTimeRate: number;
    activeTrains: number;
    avgDelay: number;
  };
  recommendations: string[];
  error: string | null;
}

const initialState: DashboardState = {
  stationName: "Loading...",
  stationData: null,
  loading: false,
  liveTime: "",
  liveDate: "",
  stats: {
    onTimeRate: 0.6,
    activeTrains: 0,
    avgDelay: 2.6,
  },
  recommendations: [
    "Train 12345 predicted delay: 4 min — reassign platform.",
    "Congestion expected at 12:40 — hold goods train.",
    "Switch Track-Siding signal to green in 2 min.",
  ],
  error: null,
};

// Async thunk to fetch station data
export const fetchStationData = createAsyncThunk(
  "dashboard/fetchStationData",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch("/data/ncb.json");
      if (!res.ok) throw new Error("Failed to fetch data");
      const data: StationData = await res.json();
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    updateClock: (state) => {
      const now = new Date();
      state.liveTime = now.toLocaleTimeString("en-US", { hour12: false });
      const day = now.getDate();
      const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
      const year = now.getFullYear();
      state.liveDate = `${day} ${weekday} ${year}`;
    },
    updateTrainProgress: (state) => {
      if (state.stationData && state.stationData.trains) {
        state.stationData.trains = state.stationData.trains.map((t) => {
          let p = t.progress + 0.002; // Global simulation speed
          if (p > 1) p = 0;
          return { ...t, progress: p };
        });
        // Update active trains count based on data
        state.stats.activeTrains = state.stationData.trains.length;
      }
    },
    setStationData: (state, action: PayloadAction<StationData>) => {
        state.stationData = action.payload;
        state.stationName = action.payload.station;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStationData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStationData.fulfilled, (state, action) => {
        state.loading = false;
        state.stationData = action.payload;
        state.stationName = action.payload.station;
        state.stats.activeTrains = action.payload.trains.length;
      })
      .addCase(fetchStationData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { updateClock, updateTrainProgress, setStationData } = dashboardSlice.actions;
export default dashboardSlice.reducer;
