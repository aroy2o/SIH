import { motion } from "framer-motion";
import { useSelector } from "react-redux";
import { MapPin, ChevronDown } from "lucide-react";
import type { RootState } from "../../../store/store";
import NCBTrackRenderer from "../../NBCTracker";

export default function StationMapCard() {
  const stationName = useSelector((state: RootState) => state.dashboard.stationName);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-white">Live Corridor View</h3>
      </div>

      <div className="bg-[#0F172A]/60 backdrop-blur-md border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden">
        {/* Header inside map card */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2 text-blue-400">
            <MapPin size={18} />
            <span className="font-semibold text-white tracking-wide">Railway Corridor Map</span>
          </div>
          
          <button className="flex items-center gap-2 px-3 py-1.5 bg-[#1E293B] border border-slate-700 rounded-lg text-sm text-slate-300 hover:text-white transition-colors">
            {stationName} Corridor
            <ChevronDown size={14} />
          </button>
        </div>

        {/* Distance Markers */}
        <div className="flex justify-between text-xs text-slate-500 mb-2 px-4 font-mono">
          <span>Distance: 0km to 50km</span>
        </div>
        <div className="flex justify-between text-xs text-slate-600 mb-6 px-4 font-mono border-b border-slate-800/50 pb-2">
          <span>0km</span>
          <span>25km</span>
          <span>50km</span>
        </div>

        {/* The Track Renderer - Preserved */}
        <div className="relative py-8 px-2 bg-[#0B1121]/50 rounded-xl border border-slate-800/50">
           <NCBTrackRenderer />
        </div>
        
        {/* Station Labels Footer */}
        <div className="flex justify-between mt-8 px-8">
            <div className="px-3 py-1 bg-[#1E293B] rounded text-xs font-medium text-slate-300 border border-slate-700">Rangia Jn</div>
            <div className="px-3 py-1 bg-[#1E293B] rounded text-xs font-medium text-slate-300 border border-slate-700">Guwahati</div>
            <div className="px-3 py-1 bg-[#1E293B] rounded text-xs font-medium text-slate-300 border border-slate-700">Barpeta Road</div>
        </div>
      </div>
    </motion.section>
  );
}
