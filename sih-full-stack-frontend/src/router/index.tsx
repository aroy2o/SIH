import { Routes, Route } from "react-router-dom";
import Home from "../pages/Home";
import Dashboard from "../components/dashboard/ControllerDashboard";
import CorridorView from "../pages/CorridorView";
import WhatIf from "../pages/WhatIf";
import OptimizationResults from "../pages/OptimizationResults";

const AppRouter = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/corridor-view" element={<CorridorView />} />
      <Route path="/what-if" element={<WhatIf />} />
      <Route path="/optimization-results" element={<OptimizationResults />} />
    </Routes>
  );
};

export default AppRouter;
