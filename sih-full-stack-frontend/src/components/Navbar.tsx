import { useState } from "react";
import { Home, Map, User, PanelLeftClose, PanelLeftOpen, LogOut, GitBranch, TableProperties } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SidebarItem from "./SidebarItem";

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <motion.aside
      initial={{ width: 260 }}
      animate={{ width: collapsed ? 80 : 260 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="relative h-screen bg-[#0B1121] border-r border-slate-800/60 flex flex-col justify-between z-50 shadow-2xl"
    >
      {/* Subtle Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-blue-900/5 to-transparent pointer-events-none" />

      <div className="relative z-10 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-6 mb-2">
          <div className="flex items-center gap-3 overflow-hidden">
             <div className="min-w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-500/30">
               <span className="text-white font-bold text-xl">A</span>
             </div>
             <AnimatePresence>
               {!collapsed && (
                 <motion.div
                   initial={{ opacity: 0, x: -10 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -10 }}
                   transition={{ duration: 0.2 }}
                 >
                   <h1 className="text-white font-bold text-lg tracking-tight leading-none">AXIS</h1>
                   <span className="text-[10px] text-blue-200/60 font-medium uppercase tracking-wider">Control Center</span>
                 </motion.div>
               )}
             </AnimatePresence>
          </div>
          
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 space-y-1 px-2">
          <SidebarItem to="/dashboard" icon={<Home size={20} />} label="Dashboard" collapsed={collapsed} />
          <SidebarItem to="/corridor-view" icon={<Map size={20} />} label="Corridor View" collapsed={collapsed} />
          <SidebarItem to="/what-if" icon={<GitBranch size={20} />} label="What If Analysis" collapsed={collapsed} />
          <SidebarItem to="/optimization-results" icon={<TableProperties size={20} />} label="Optimization Results" collapsed={collapsed} />
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800/50 mx-2 mb-2">
            <div className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${collapsed ? "justify-center" : "bg-slate-800/30 border border-slate-700/30"}`}>
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white shadow-inner border border-white/10">
                    <User size={16} />
                </div>
                {!collapsed && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 overflow-hidden"
                    >
                        <p className="text-sm font-medium text-white truncate">Controller</p>
                        <p className="text-xs text-slate-400 truncate">Station Master</p>
                    </motion.div>
                )}
                {!collapsed && (
                    <button className="text-slate-500 hover:text-red-400 transition-colors p-1">
                        <LogOut size={16} />
                    </button>
                )}
            </div>
        </div>
      </div>
    </motion.aside>
  );
}
