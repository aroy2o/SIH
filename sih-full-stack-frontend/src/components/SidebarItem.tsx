import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

interface SidebarItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  collapsed: boolean;
}

export default function SidebarItem({ to, icon, label, collapsed }: SidebarItemProps) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link to={to} className="relative flex items-center group">
      {isActive && (
        <motion.div
          layoutId="active-pill"
          className="absolute left-0 w-1 h-8 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}
      <div
        className={`
          flex items-center gap-3 px-3 py-3 mx-3 rounded-xl transition-all duration-300 w-full
          ${isActive 
            ? "bg-gradient-to-r from-blue-500/10 to-blue-500/5 text-blue-400" 
            : "text-slate-400 hover:text-slate-100 hover:bg-white/5"
          }
        `}
      >
        <div className={`transition-colors duration-300 ${isActive ? "text-blue-400" : "text-slate-400 group-hover:text-slate-100"}`}>
          {icon}
        </div>
        
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="font-medium whitespace-nowrap text-sm tracking-wide"
          >
            {label}
          </motion.span>
        )}
      </div>
      
      {/* Tooltip for collapsed state */}
      {collapsed && (
        <div className="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 border border-slate-700 shadow-xl">
          {label}
        </div>
      )}
    </Link>
  );
}
