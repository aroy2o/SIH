import { useEffect } from "react";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "../../store/store";
import { fetchStationData, updateClock, updateTrainProgress } from "../../store/dashboardSlice";

import Sidebar from "../Navbar";
import DashboardHeader from "./header/DashboardHeader";
import StationMapCard from "./widgets/StationMapCard";
import AiRecommendations from "./widgets/AiRecommendations";
import LiveStats from "./widgets/LiveStats";
import QuickActions from "./widgets/QuickActions";

export default function ControllerDashboard() {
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
        <div className="max-w-7xl mx-auto space-y-8">
          <DashboardHeader />
          
          {/* System Performance Section */}
          <LiveStats />

          {/* Live Corridor View Section */}
          <StationMapCard />

          {/* Bottom Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
               <AiRecommendations />
            </div>
            <div>
               <QuickActions />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

