import { motion } from "framer-motion";
import { Zap } from "lucide-react";

export default function QuickActions() {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-[#0F172A]/60 backdrop-blur-md border border-slate-800 p-5 rounded-xl shadow-lg h-full"
    >
      <div className="flex items-center gap-2 mb-4">
        <Zap className="text-amber-400" size={18} />
        <h3 className="font-semibold text-lg text-white">
          Quick Actions
        </h3>
      </div>

      <div className="flex flex-col gap-3">
        <button className="w-full px-4 py-2.5 bg-emerald-600/20 text-emerald-400 border border-emerald-600/30 rounded-lg hover:bg-emerald-600/30 transition-all text-sm font-medium text-left flex items-center justify-between group">
          Set Signal Green
          <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
        </button>

        <button className="w-full px-4 py-2.5 bg-amber-600/20 text-amber-400 border border-amber-600/30 rounded-lg hover:bg-amber-600/30 transition-all text-sm font-medium text-left flex items-center justify-between group">
          Hold on Siding
          <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
        </button>

        <button className="w-full px-4 py-2.5 bg-red-600/20 text-red-400 border border-red-600/30 rounded-lg hover:bg-red-600/30 transition-all text-sm font-medium text-left flex items-center justify-between group">
          Emergency Stop
          <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
        </button>
      </div>
    </motion.div>
  );
}
