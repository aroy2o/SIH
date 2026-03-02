import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

// --- Types based on Backend Schema ---

export interface StationSchema {
  id: string;
  name: string;
  distance_km: number;
  has_loop: boolean;
  platform_count: number;
  loop_platforms: number;
}

export interface TrajectoryPoint {
  time: number;
  distance: number;
}

export interface TrainTrajectory {
  train_id: string;
  train_name: string;
  train_type: string;
  points: TrajectoryPoint[];
  color?: string;
}

export interface ConflictSchema {
  type: string;
  train1_id: string;
  train2_id: string;
  location: string;
  time_min: number;
  severity: string;
  description: string;
}

export interface KPISchema {
  total_stations: number;
  total_blocks: number;
  total_trains: number;
  total_conflicts: number;
  critical_conflicts: number;
  warning_conflicts: number;
}

export interface GraphDataResponse {
  stations: StationSchema[];
  trajectories: TrainTrajectory[];
  conflicts: ConflictSchema[];
  kpis: KPISchema;
}

export interface OptimizationRecommendation {
  type: string;
  description: string;
  impact: string;
  throughput_gain: string;
  details?: any;
}

export interface OptimizationResponse {
  recommendations: OptimizationRecommendation[];
}

interface SimulationState {
  projectId: string | null;
  rawNetworkData: any | null;
  graphData: GraphDataResponse | null;
  optimizationResults: OptimizationResponse | null;
  loading: boolean;
  optimizing: boolean;
  error: string | null;
}

const initialState: SimulationState = {
  projectId: null,
  rawNetworkData: null,
  graphData: null,
  optimizationResults: null,
  loading: false,
  optimizing: false,
  error: null,
};

// --- Async Thunk ---

export const uploadProject = createAsyncThunk(
  "simulation/uploadProject",
  async (jsonData: any, { rejectWithValue }) => {
    try {
      const response = await fetch("http://localhost:8000/api/v1/project/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jsonData),
      });
      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      return { projectId: data.project_id, rawData: data.data };
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const addTrainToProject = createAsyncThunk(
  "simulation/addTrainToProject",
  async ({ projectId, train }: { projectId: string; train: any }, { rejectWithValue }) => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/project/${projectId}/train`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(train),
      });
      if (!response.ok) throw new Error(await response.text());
      return await response.json(); // Returns updated graph data
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const addStationToProject = createAsyncThunk(
  "simulation/addStationToProject",
  async ({ projectId, station }: { projectId: string; station: any }, { rejectWithValue }) => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/project/${projectId}/station`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(station),
      });
      if (!response.ok) throw new Error(await response.text());
      return await response.json(); // Returns updated graph data
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const optimizeProject = createAsyncThunk(
  "simulation/optimizeProject",
  async (projectId: string, { rejectWithValue }) => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/project/${projectId}/optimize`, {
        method: "GET",
      });
      if (!response.ok) throw new Error(await response.text());
      return await response.json();
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateStationInProject = createAsyncThunk(
  "simulation/updateStationInProject",
  async ({ projectId, stationId, updates }: { projectId: string; stationId: string; updates: any }, { rejectWithValue }) => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/project/${projectId}/station/${stationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error(await response.text());
      return await response.json(); // Returns updated graph data
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchGraphDataFromJson = createAsyncThunk(
  "simulation/fetchGraphDataFromJson",
  async (jsonData: any, { rejectWithValue }) => {
    try {
      const response = await fetch("http://localhost:8000/api/v1/graph/data-json", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jsonData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend Error: ${response.status} - ${errorText}`);
      }

      const data: GraphDataResponse = await response.json();
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const optimizeScheduleFromJson = createAsyncThunk(
  "simulation/optimizeScheduleFromJson",
  async (jsonData: any, { rejectWithValue }) => {
    try {
      const response = await fetch("http://localhost:8000/api/v1/optimize/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jsonData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend Error: ${response.status} - ${errorText}`);
      }

      const data: OptimizationResponse = await response.json();
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchGraphData = createAsyncThunk(
  "simulation/fetchGraphData",
  async (file: File, { rejectWithValue }) => {
    try {
      // 1. Prepare FormData with the uploaded file
      const formData = new FormData();
      formData.append("file", file);

      // 2. Send to Backend
      const response = await fetch("http://localhost:8000/api/v1/graph/data", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend Error: ${response.status} - ${errorText}`);
      }

      const data: GraphDataResponse = await response.json();
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const optimizeSchedule = createAsyncThunk(
  "simulation/optimizeSchedule",
  async (file: File, { rejectWithValue }) => {
    try {
      // Read file content as text/json
      const text = await file.text();
      const jsonData = JSON.parse(text);

      const response = await fetch("http://localhost:8000/api/v1/optimize/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jsonData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Backend Error: ${response.status} - ${errorText}`);
      }

      const data: OptimizationResponse = await response.json();
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

const simulationSlice = createSlice({
  name: "simulation",
  initialState,
  reducers: {
    setRawNetworkData: (state, action: PayloadAction<any>) => {
      state.rawNetworkData = action.payload;
    },
    addTrain: (state, action: PayloadAction<any>) => {
      if (state.rawNetworkData && state.rawNetworkData.trains) {
        state.rawNetworkData.trains.push(action.payload);
      }
    },
    addStation: (state, action: PayloadAction<any>) => {
      if (state.rawNetworkData && state.rawNetworkData.stations) {
        state.rawNetworkData.stations.push(action.payload);
        // Sort stations by distance
        state.rawNetworkData.stations.sort((a: any, b: any) => a.distance_km - b.distance_km);
      }
    },
    updateStation: (state, action: PayloadAction<{ id: string; updates: any }>) => {
      if (state.rawNetworkData && state.rawNetworkData.stations) {
        const station = state.rawNetworkData.stations.find((s: any) => s.id === action.payload.id);
        if (station) {
          Object.assign(station, action.payload.updates);
        }
      }
    },
    clearSimulation: (state) => {
      state.projectId = null;
      state.rawNetworkData = null;
      state.graphData = null;
      state.optimizationResults = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Upload Project
    builder
      .addCase(uploadProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projectId = action.payload.projectId;
        state.rawNetworkData = action.payload.rawData;
      })
      .addCase(uploadProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Add Train
    builder
      .addCase(addTrainToProject.fulfilled, (state, action) => {
        state.graphData = action.payload;
        if (state.rawNetworkData) {
            state.rawNetworkData.trains.push(action.meta.arg.train);
        }
      });

    // Add Station
    builder
      .addCase(addStationToProject.fulfilled, (state, action) => {
        state.graphData = action.payload;
        if (state.rawNetworkData) {
            state.rawNetworkData.stations.push(action.meta.arg.station);
            state.rawNetworkData.stations.sort((a: any, b: any) => a.distance_km - b.distance_km);
        }
      });

    // Update Station
    builder
      .addCase(updateStationInProject.fulfilled, (state, action) => {
        state.graphData = action.payload;
        if (state.rawNetworkData) {
            const { stationId, updates } = action.meta.arg;
            const station = state.rawNetworkData.stations.find((s: any) => s.id === stationId);
            if (station) {
                Object.assign(station, updates);
            }
        }
      });

    // Optimize Project
    builder
      .addCase(optimizeProject.pending, (state) => {
        state.optimizing = true;
        state.error = null;
      })
      .addCase(optimizeProject.fulfilled, (state, action) => {
        state.optimizing = false;
        state.optimizationResults = action.payload;
      })
      .addCase(optimizeProject.rejected, (state, action) => {
        state.optimizing = false;
        state.error = action.payload as string;
      });

    // Graph Data JSON
    builder
      .addCase(fetchGraphDataFromJson.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGraphDataFromJson.fulfilled, (state, action: PayloadAction<GraphDataResponse>) => {
        state.loading = false;
        state.graphData = action.payload;
      })
      .addCase(fetchGraphDataFromJson.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Optimization JSON
    builder
      .addCase(optimizeScheduleFromJson.pending, (state) => {
        state.optimizing = true;
        state.error = null;
      })
      .addCase(optimizeScheduleFromJson.fulfilled, (state, action: PayloadAction<OptimizationResponse>) => {
        state.optimizing = false;
        state.optimizationResults = action.payload;
      })
      .addCase(optimizeScheduleFromJson.rejected, (state, action) => {
        state.optimizing = false;
        state.error = action.payload as string;
      });

    // Graph Data File (Legacy/Initial Load)
    builder
      .addCase(fetchGraphData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGraphData.fulfilled, (state, action: PayloadAction<GraphDataResponse>) => {
        state.loading = false;
        state.graphData = action.payload;
      })
      .addCase(fetchGraphData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Optimization
    builder
      .addCase(optimizeSchedule.pending, (state) => {
        state.optimizing = true;
        state.error = null;
      })
      .addCase(optimizeSchedule.fulfilled, (state, action: PayloadAction<OptimizationResponse>) => {
        state.optimizing = false;
        state.optimizationResults = action.payload;
      })
      .addCase(optimizeSchedule.rejected, (state, action) => {
        state.optimizing = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearSimulation, setRawNetworkData, addTrain, addStation, updateStation } = simulationSlice.actions;
export default simulationSlice.reducer;
