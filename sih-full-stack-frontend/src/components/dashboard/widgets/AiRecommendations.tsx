import { motion } from "framer-motion";
import { useSelector } from "react-redux";
import { Sparkles } from "lucide-react";
import type { RootState } from "../../../store/store";

export default function AiRecommendations() {
  const recommendations = useSelector((state: RootState) => state.dashboard.recommendations);

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-[#0F172A]/60 backdrop-blur-md border border-slate-800 p-5 rounded-xl shadow-lg h-full"
    >
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="text-purple-400" size={18} />
        <h3 className="font-semibold text-lg text-white">
          AI Insights
        </h3>
      </div>

      <ul className="space-y-3">
        {recommendations.map((rec, index) => (
          <li key={index} className="flex gap-3 text-sm text-slate-300 bg-[#1E293B]/50 p-3 rounded-lg border border-slate-700/50">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 shrink-0"></span>
            {rec}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
