import { configureStore } from "@reduxjs/toolkit";
import dashboardReducer from "./dashboardSlice";
import simulationReducer from "./simulationSlice";

export const store = configureStore({
  reducer: {
    dashboard: dashboardReducer,
    simulation: simulationReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
