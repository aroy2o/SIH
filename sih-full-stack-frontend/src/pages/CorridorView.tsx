import { useEffect } from "react";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "../store/store";
import { fetchStationData, updateClock, updateTrainProgress } from "../store/dashboardSlice";

import Sidebar from "../components/Navbar";
import DashboardHeader from "../components/dashboard/header/DashboardHeader";
import CorridorMapRenderer from "../components/CorridorMapRenderer";

export default function CorridorView() {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    // Initial fetch
    dispatch(fetchStationData());

    // Clock interval
    const clockInterval = setInterval(() => {
      dispatch(updateClock());
    }, 1000);

    // Train simulation interval
    const trainInterval = setInterval(() => {
      dispatch(updateTrainProgress());
    }, 50);

    return () => {
      clearInterval(clockInterval);
      clearInterval(trainInterval);
    };
  }, [dispatch]);

  return (
    <div className="flex h-screen bg-[#0B1121] text-white overflow-hidden font-sans selection:bg-blue-500/30">
      <Sidebar />

      <main className="flex-1 p-4 md:p-8 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        <div className="max-w-full mx-auto space-y-8 h-full flex flex-col">
          <DashboardHeader />
          
          {/* Full Screen Map View */}
          <div className="flex-1 min-h-[600px]">
             <CorridorMapRenderer />
          </div>
        </div>
      </main>
    </div>
  );
}
