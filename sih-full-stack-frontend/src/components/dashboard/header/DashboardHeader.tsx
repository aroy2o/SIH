import { motion } from "framer-motion";
import { Bell, Calendar, Clock, Search, User } from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../../../store/store";

export default function DashboardHeader() {
  const { liveTime, liveDate } = useSelector(
    (state: RootState) => state.dashboard
  );

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative z-10 flex flex-col gap-6 mb-8"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        {/* Search Bar */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Search train, station, or alert..." 
            className="bg-[#1E293B] border border-slate-700 text-slate-200 pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 w-64 placeholder:text-slate-500 text-sm"
          />
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-4">
           {/* Date & Time */}
           <div className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-400 bg-[#1E293B] px-4 py-2 rounded-lg border border-slate-700/50">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-blue-400" />
              <span className="tabular-nums text-slate-200">{liveTime}</span>
            </div>
            <div className="w-px h-4 bg-slate-700"></div>
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-slate-400" />
              <span>{liveDate}</span>
            </div>
          </div>

          <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0B1121]"></span>
          </button>
          
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs ring-2 ring-[#0B1121]">
            <User size={14} />
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] border border-slate-800 p-8 md:p-10 text-center shadow-2xl">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&q=80')] opacity-10 bg-cover bg-center mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-transparent to-transparent"></div>
        
        <div className="relative z-10 space-y-2">
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-5xl font-bold text-white tracking-tight"
          >
            Axis Control Center
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-slate-400 text-lg font-light"
          >
            Railway corridor Management System
          </motion.p>
        </div>
      </div>
    </motion.header>
  );
}