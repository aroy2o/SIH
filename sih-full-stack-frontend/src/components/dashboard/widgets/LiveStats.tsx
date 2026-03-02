import { motion } from "framer-motion";
import { useSelector } from "react-redux";
import { Clock, TrainFront, Activity, Zap } from "lucide-react";
import type { RootState } from "../../../store/store";

export default function LiveStats() {
  const stats = useSelector((state: RootState) => state.dashboard.stats);

  const statCards = [
    {
      label: "Punctuality Rate",
      value: `${stats.onTimeRate}%`,
      change: "+2.1%",
      isPositive: true,
      desc: "On-time performance",
      icon: <Clock size={16} className="text-blue-400" />,
      color: "blue"
    },
    {
      label: "Average Delay",
      value: `${stats.avgDelay} min`,
      change: "-0.8 min",
      isPositive: true, // Negative delay is good
      desc: "System-wide delays",
      icon: <TrainFront size={16} className="text-indigo-400" />,
      color: "indigo"
    },
    {
      label: "Throughput",
      value: "342",
      change: "+18",
      isPositive: true,
      desc: "Trains per hour",
      icon: <Activity size={16} className="text-emerald-400" />,
      color: "emerald"
    },
    {
      label: "Utilization",
      value: "78.5%",
      change: "+3.2%",
      isPositive: true,
      desc: "Network capacity",
      icon: <Zap size={16} className="text-amber-400" />,
      color: "amber"
    }
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold text-white">System Performance</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={index}
            whileHover={{ y: -2 }}
            className="bg-[#0F172A]/60 backdrop-blur-md border border-slate-800 p-5 rounded-xl shadow-lg relative overflow-hidden group"
          >
            <div className={`absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity bg-${stat.color}-500/20 rounded-bl-2xl`}>
               {stat.icon}
            </div>
            
            <div className="flex justify-between items-start mb-4">
              <span className="text-slate-400 text-sm font-medium">{stat.label}</span>
              <div className={`p-1.5 rounded-lg bg-${stat.color}-500/10 border border-${stat.color}-500/20`}>
                {stat.icon}
              </div>
            </div>

            <div className="flex items-baseline gap-3 mb-1">
              <span className="text-2xl font-bold text-white">{stat.value}</span>
              <span className={`text-xs font-medium ${stat.isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                {stat.change}
              </span>
            </div>
            
            <p className="text-xs text-slate-500">{stat.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
