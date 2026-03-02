import React, { useState, useMemo } from 'react';
import { Play, RotateCcw, AlertTriangle, Train, Activity, CheckCircle2, BarChart3, Zap, Upload, FileJson, X, MapPin } from 'lucide-react';
import Sidebar from '../components/Navbar';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { 
  fetchGraphData, fetchGraphDataFromJson, clearSimulation, 
  optimizeSchedule, optimizeScheduleFromJson, setRawNetworkData, 
  addTrain, addStation, uploadProject, addTrainToProject, 
  addStationToProject, optimizeProject, updateStationInProject 
} from '../store/simulationSlice';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
);


export default function WhatIf() {
  // --- STATE MANAGEMENT ---
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showTrainModal, setShowTrainModal] = useState(false);
  const [showStationModal, setShowStationModal] = useState(false);
  const [showManageStationsModal, setShowManageStationsModal] = useState(false);
  
  // Form State
  const [newTrain, setNewTrain] = useState({
    id: '', name: '', category: 'EXPRESS', direction: 'UP', origin: '', destination: '', 
    scheduled_departure: '08:00', route_stations: [] as string[]
  });
  const [newStation, setNewStation] = useState({
    id: '', name: '', distance_km: 0, has_loop: false, platform_count: 2
  });

  // Redux Integration
  const dispatch = useDispatch<AppDispatch>();
  const { graphData, loading, error, optimizationResults, optimizing, rawNetworkData, projectId } = useSelector((state: RootState) => state.simulation);

  // Simulation State (Mapped from Redux)
  const simulationState = loading ? 'loading' : graphData ? 'complete' : 'idle';
  const [loadingStep, setLoadingStep] = useState('');

  // --- HANDLERS ---
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
  };

  const runSimulation = async () => {
    if (!selectedFile) return;

    // 1. The "Thinking" Phase - Fake Loading Steps
    const steps = ["Uploading Data...", "Refactoring & Seeding DB...", "Initializing Graph Engine...", "Computing Trajectories..."];
    let stepIdx = 0;
    setLoadingStep(steps[0]);

    const interval = setInterval(() => {
      stepIdx++;
      if (stepIdx < steps.length) setLoadingStep(steps[stepIdx]);
    }, 800);

    try {
      // Parse File
      const text = await selectedFile.text();
      const jsonData = JSON.parse(text);
      
      // Upload to DB (Refactor & Seed)
      const result = await dispatch(uploadProject(jsonData)).unwrap();
      
      // Fetch Graph Data (using the new project ID if we had a separate endpoint, 
      // but for now we can use the JSON response or call a get endpoint. 
      // Let's use the JSON approach for immediate feedback or fetchGraphDataFromJson with the refactored data)
      
      await dispatch(fetchGraphDataFromJson(result.rawData)).unwrap();
      
      clearInterval(interval);
    } catch (err) {
      clearInterval(interval);
      console.error("Simulation failed:", err);
    }
  };

  const handleOptimize = () => {
    if (projectId) {
      dispatch(optimizeProject(projectId));
    } else if (rawNetworkData) {
      dispatch(optimizeScheduleFromJson(rawNetworkData));
    }
  };

  const resetSimulation = () => {
    dispatch(clearSimulation());
    setSelectedFile(null);
  };

  const handleAddTrain = async () => {
    // Basic validation
    if (!newTrain.id || !newTrain.origin || !newTrain.destination) return;
    
    // Create train object (simplified for demo)
    const trainToAdd = {
      ...newTrain,
      route_stations: [newTrain.origin, newTrain.destination] // Simplified route
    };
    
    if (projectId) {
      await dispatch(addTrainToProject({ projectId, train: trainToAdd }));
    } else {
      // Fallback to local state if no project ID (legacy)
      dispatch(addTrain(trainToAdd));
      if (rawNetworkData) {
        const updatedData = {
          ...rawNetworkData,
          trains: [...rawNetworkData.trains, trainToAdd]
        };
        dispatch(fetchGraphDataFromJson(updatedData));
      }
    }
    setShowTrainModal(false);
  };

  const handleAddStation = async () => {
    if (!newStation.id || !newStation.name) return;
    
    if (projectId) {
      await dispatch(addStationToProject({ projectId, station: newStation }));
    } else {
      dispatch(addStation(newStation));
      if (rawNetworkData) {
        const updatedData = {
          ...rawNetworkData,
          stations: [...rawNetworkData.stations, newStation].sort((a: any, b: any) => a.distance_km - b.distance_km)
        };
        dispatch(fetchGraphDataFromJson(updatedData));
      }
    }
    setShowStationModal(false);
  };

  const handleUpdateStationLoop = async (stationId: string, hasLoop: boolean) => {
    if (projectId) {
      await dispatch(updateStationInProject({ projectId, stationId, updates: { has_loop: hasLoop } }));
    }
  };

  // --- CHART CONFIGURATION ---
  const chartData = useMemo(() => {
    if (!graphData) return null;

    const datasets = graphData.trajectories.map((traj) => {
      const startDist = traj.points[0]?.distance ?? 0;
      const endDist = traj.points[traj.points.length - 1]?.distance ?? 0;
      
      // Visual Direction:
      // If Y-axis is standard (0 at bottom), increasing distance is Bottom-to-Top.
      const isBottomToTop = endDist > startDist;

      return {
        label: traj.train_name,
        data: traj.points.map(p => ({ x: p.time, y: p.distance })),
        borderColor: traj.color || (traj.train_type === 'Rajdhani' ? '#ef4444' : '#3b82f6'),
        backgroundColor: traj.color || (traj.train_type === 'Rajdhani' ? '#ef4444' : '#3b82f6'),
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.1,
        // User Request: "show --- if bottom to top and show starait line if top to bottom"
        borderDash: isBottomToTop ? [5, 5] : [], 
      };
    });

    return {
      datasets,
    };
  }, [graphData]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    elements: {
        point: {
            radius: 0,
            hitRadius: 10,
        },
        line: {
            borderWidth: 1.5,
        }
    },
    scales: {
      x: {
        type: 'linear' as const,
        position: 'bottom' as const,
        title: {
          display: true,
          text: 'Time (HH:MM)',
          color: '#94a3b8'
        },
        grid: {
          color: '#334155',
          drawBorder: false,
        },
        ticks: {
          color: '#94a3b8',
          callback: function(value: any) {
            const totalMinutes = value;
            const hours = Math.floor(totalMinutes / 60) % 24;
            const mins = Math.floor(totalMinutes % 60);
            return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
          }
        }
      },
      y: {
        type: 'linear' as const,
        reverse: false, // Fixed: Set to false to correct "upside down" orientation
        title: {
          display: true,
          text: 'Distance (km)',
          color: '#94a3b8'
        },
        grid: {
          color: '#334155',
          drawBorder: false,
        },
        ticks: {
          color: '#94a3b8',
          callback: function(value: any) {
             if (!graphData) return value;
             const station = graphData.stations.find(s => Math.abs(s.distance_km - (value as number)) < 0.5);
             return station ? station.name : value;
          }
        }
      }
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'nearest' as const,
        intersect: false,
        callbacks: {
            label: function(context: any) {
                const label = context.dataset.label || '';
                const x = context.parsed.x;
                const y = context.parsed.y;
                
                const hours = Math.floor(x / 60) % 24;
                const mins = Math.floor(x % 60);
                const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
                
                return `${label}: ${timeStr} @ ${y.toFixed(2)} km`;
            }
        }
      },
    },
  };

  return (
    <div className="flex h-screen bg-[#0B1121] text-slate-200 overflow-hidden font-sans">
      <Sidebar />
      
      {/* --- CONFIGURATOR PANEL --- */}
      <div className="w-96 border-r border-slate-800/60 bg-[#0f172a]/80 backdrop-blur-xl flex flex-col z-20 shadow-2xl">
        <div className="p-8 border-b border-slate-800/60">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3 tracking-tight">
            <Activity className="text-blue-500" size={28} />
            What-If
          </h1>
          <p className="text-slate-400 text-sm mt-2 leading-relaxed">Upload simulation data to predict operational impacts and optimize schedules.</p>
        </div>

        <div className="flex-1 p-8 space-y-8 overflow-y-auto">
            {/* File Upload Section */}
            <div className="space-y-4">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Upload Data</label>
                
                {!selectedFile ? (
                  <div className="border-2 border-dashed border-slate-700/50 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:border-blue-500/50 hover:bg-slate-800/30 transition-all duration-300 group cursor-pointer relative bg-slate-900/20">
                    <input 
                      type="file" 
                      accept=".json"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-black/20">
                      <Upload className="text-blue-400" size={24} />
                    </div>
                    <p className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">Click to upload JSON</p>
                    <p className="text-xs text-slate-500 mt-1">or drag and drop file here</p>
                  </div>
                ) : (
                  <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-4 flex items-center gap-4 group hover:bg-slate-800/60 transition-colors shadow-sm">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 shrink-0">
                      <FileJson size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{selectedFile.name}</p>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button 
                      onClick={clearFile}
                      className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-colors"
                    >
                      <X size={18} />
                    </button>
                  </div>
                )}
            </div>

            {/* Instructions */}
            <div className="bg-gradient-to-br from-blue-900/10 to-slate-900/10 border border-blue-500/10 rounded-2xl p-5">
              <h4 className="text-sm font-bold text-blue-400 mb-3 flex items-center gap-2">
                <Zap size={16} />
                How it works
              </h4>
              <ul className="text-xs text-slate-400 space-y-2.5 list-disc pl-4 leading-relaxed">
                <li>Upload a JSON file containing train schedules and network configuration.</li>
                <li>The backend Graph Engine will process the data.</li>
                <li>View the Time-Distance graph and detected conflicts on the right.</li>
              </ul>
            </div>
        </div>

        {/* Action Buttons */}
        <div className="p-8 border-t border-slate-800/60 bg-slate-900/40 backdrop-blur-sm space-y-4">
            
            {/* Edit Controls - Only show if data is loaded */}
            {rawNetworkData && (
              <div className="grid grid-cols-3 gap-2 mb-4">
                <button
                  onClick={() => setShowTrainModal(true)}
                  className="bg-slate-800 hover:bg-slate-700 text-blue-400 text-xs font-bold py-3 px-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all border border-slate-700 hover:border-blue-500/30"
                >
                  <Train size={18} />
                  Add Train
                </button>
                <button
                  onClick={() => setShowStationModal(true)}
                  className="bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-bold py-3 px-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all border border-slate-700 hover:border-emerald-500/30"
                >
                  <MapPin size={18} />
                  Add Stn
                </button>
                <button
                  onClick={() => setShowManageStationsModal(true)}
                  className="bg-slate-800 hover:bg-slate-700 text-purple-400 text-xs font-bold py-3 px-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all border border-slate-700 hover:border-purple-500/30"
                >
                  <Activity size={18} />
                  Loops
                </button>
              </div>
            )}

            <button 
                onClick={runSimulation}
                disabled={simulationState === 'loading' || !selectedFile}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-900/20 hover:shadow-blue-900/40 hover:-translate-y-0.5 active:translate-y-0"
            >
                {simulationState === 'loading' ? (
                    <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processing...
                    </>
                ) : (
                    <>
                        <Play size={20} fill="currentColor" />
                        Generate Graph
                    </>
                )}
            </button>

            <button 
                onClick={handleOptimize}
                disabled={simulationState !== 'complete' || optimizing}
                className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-900/20 hover:shadow-emerald-900/40 hover:-translate-y-0.5 active:translate-y-0"
            >
                {optimizing ? (
                    <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Optimizing...
                    </>
                ) : (
                    <>
                        <Zap size={20} fill="currentColor" />
                        Optimize Schedule
                    </>
                )}
            </button>

            {error && (
              <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-start gap-3">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}
        </div>
      </div>

      {/* --- RESULTS DASHBOARD --- */}
      <div className="flex-1 bg-[#0B1121] relative overflow-hidden flex flex-col">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-20 pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
        </div>

        {/* IDLE STATE */}
        {simulationState === 'idle' && (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                <div className="w-32 h-32 bg-slate-800/30 rounded-full flex items-center justify-center mb-8 border border-slate-700/50 shadow-2xl shadow-blue-900/10 relative">
                    <div className="absolute inset-0 rounded-full border border-blue-500/20 animate-ping opacity-20"></div>
                    <Activity size={64} className="text-slate-600" />
                </div>
                <h3 className="text-3xl font-bold text-white tracking-tight">Ready to Simulate</h3>
                <p className="max-w-md text-center mt-4 text-slate-400 leading-relaxed">
                  Upload a JSON file on the left panel and run the simulation to see potential network impacts and optimize schedules.
                </p>
            </div>
        )}

        {/* LOADING STATE */}
        {simulationState === 'loading' && (
            <div className="flex-1 flex flex-col items-center justify-center z-10">
                <div className="relative w-80 h-1 bg-slate-800 rounded-full overflow-hidden mb-6">
                    <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600 animate-[loading_2s_ease-in-out_infinite] w-1/2 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                </div>
                <p className="text-blue-400 font-mono text-sm animate-pulse tracking-widest uppercase">{loadingStep}</p>
                <style>{`
                    @keyframes loading {
                        0% { left: -50%; }
                        100% { left: 100%; }
                    }
                `}</style>
            </div>
        )}

        {/* COMPLETE STATE */}
        {simulationState === 'complete' && graphData && (
            <div className="flex-1 p-8 overflow-y-auto z-10 animate-in fade-in zoom-in-95 duration-500">
                <div className="max-w-6xl mx-auto space-y-8">
                    
                    {/* Top Bar: Scenario Info & Reset */}
                    <div className="flex justify-between items-end border-b border-slate-800/60 pb-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h2 className="text-3xl font-bold text-white tracking-tight">Simulation Results</h2>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20 uppercase tracking-wider">
                                    Analysis Complete
                                </span>
                            </div>
                            <p className="text-slate-400 text-sm">
                                Optimization engine has processed <span className="text-white font-mono">{graphData.kpis.total_trains}</span> trains across <span className="text-white font-mono">{graphData.kpis.total_stations}</span> stations.
                            </p>
                        </div>
                        <button 
                            onClick={resetSimulation} 
                            className="group flex items-center gap-2 px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg border border-slate-700/50 hover:border-slate-600 transition-all"
                        >
                            <RotateCcw size={16} className="group-hover:-rotate-180 transition-transform duration-500" />
                            <span className="text-sm font-medium">Reset Simulation</span>
                        </button>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 gap-6">
                        {/* Metric 1: Total Trains */}
                        <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl relative overflow-hidden group hover:border-blue-500/30 transition-colors">
                            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Train size={64} />
                            </div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                                    <Train size={20} />
                                </div>
                                <div className="text-slate-400 text-xs font-bold uppercase tracking-widest">Total Trains</div>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <div className="text-4xl font-bold text-white tracking-tight">{graphData.kpis.total_trains}</div>
                                <div className="text-sm text-slate-500 font-medium">active units</div>
                            </div>
                        </div>

                        {/* Metric 3: Stations */}
                        <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
                            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Zap size={64} />
                            </div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                                    <Zap size={20} />
                                </div>
                                <div className="text-slate-400 text-xs font-bold uppercase tracking-widest">Network</div>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <div className="text-4xl font-bold text-white tracking-tight">{graphData.kpis.total_stations}</div>
                                <div className="text-sm text-slate-500 font-medium">stations</div>
                            </div>
                            <div className="mt-2 text-xs font-medium text-emerald-400/80 bg-emerald-500/5 inline-block px-2 py-1 rounded border border-emerald-500/10">
                                {graphData.kpis.total_blocks} Block Sections
                            </div>
                        </div>
                    </div>

                    {/* Main Content Grid */}
                    <div className="flex flex-col h-[600px]">
                        
                        {/* Time-Distance Chart (Chart.js) */}
                        <div className="flex-1 bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-1 flex flex-col shadow-xl">
                            <div className="px-6 py-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/20 rounded-t-2xl">
                                <h3 className="font-bold text-white flex items-center gap-2.5">
                                    <BarChart3 size={20} className="text-blue-400" />
                                    Time-Distance Graph
                                </h3>
                                <div className="flex gap-2">
                                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-800 px-2 py-1 rounded border border-slate-700">
                                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                        Train Path
                                    </span>
                                </div>
                            </div>
                            
                            <div className="flex-1 relative bg-slate-900/40 m-1 rounded-xl overflow-hidden">
                                {chartData && <Line data={chartData} options={chartOptions} />}
                            </div>
                        </div>

                        {/* Optimization Results */}
                        {optimizationResults && (
                            <div className="bg-slate-800/40 backdrop-blur-xl border border-emerald-500/30 rounded-2xl p-6 shadow-xl animate-in slide-in-from-bottom-10 duration-500">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                                        <Zap size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white">Optimization Recommendations</h3>
                                        <p className="text-slate-400 text-sm">AI-driven insights to improve network throughput.</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {optimizationResults.recommendations.map((rec, idx) => (
                                        <div key={idx} className="bg-slate-900/40 border border-slate-700/50 rounded-xl p-5 hover:border-emerald-500/30 transition-colors">
                                            <div className="flex justify-between items-start mb-3">
                                                <span className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-400 border border-slate-700">
                                                    {rec.type.replace('_', ' ')}
                                                </span>
                                                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                                    rec.impact === 'High' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                                                    rec.impact === 'Medium' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' : 
                                                    'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                                }`}>
                                                    {rec.impact} Impact
                                                </span>
                                            </div>
                                            <p className="text-slate-200 font-medium mb-3 leading-relaxed">
                                                {rec.description}
                                            </p>
                                            <div className="flex items-center gap-2 text-sm text-emerald-400 font-semibold bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/10">
                                                <Activity size={16} />
                                                {rec.throughput_gain}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        )}
      </div>

      {/* --- MODALS --- */}
      {showTrainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Train size={24} className="text-blue-400" /> Add New Train
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Train ID</label>
                <input 
                  type="text" 
                  value={newTrain.id}
                  onChange={e => setNewTrain({...newTrain, id: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-blue-500 outline-none"
                  placeholder="e.g., T-999"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Train Name</label>
                <input 
                  type="text" 
                  value={newTrain.name}
                  onChange={e => setNewTrain({...newTrain, name: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-blue-500 outline-none"
                  placeholder="e.g., Special Express"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Origin</label>
                  <input 
                    type="text" 
                    value={newTrain.origin}
                    onChange={e => setNewTrain({...newTrain, origin: e.target.value})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-blue-500 outline-none"
                    placeholder="Station ID"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Destination</label>
                  <input 
                    type="text" 
                    value={newTrain.destination}
                    onChange={e => setNewTrain({...newTrain, destination: e.target.value})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-blue-500 outline-none"
                    placeholder="Station ID"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => setShowTrainModal(false)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAddTrain}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition-colors"
                >
                  Add Train
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showStationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <MapPin size={24} className="text-emerald-400" /> Add New Station
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Station ID</label>
                <input 
                  type="text" 
                  value={newStation.id}
                  onChange={e => setNewStation({...newStation, id: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-emerald-500 outline-none"
                  placeholder="e.g., STN-X"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Station Name</label>
                <input 
                  type="text" 
                  value={newStation.name}
                  onChange={e => setNewStation({...newStation, name: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-emerald-500 outline-none"
                  placeholder="e.g., New Station"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Distance (km)</label>
                <input 
                  type="number" 
                  value={newStation.distance_km}
                  onChange={e => setNewStation({...newStation, distance_km: parseFloat(e.target.value)})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white text-sm focus:border-emerald-500 outline-none"
                  placeholder="0.0"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input 
                  type="checkbox" 
                  id="hasLoop"
                  checked={newStation.has_loop}
                  onChange={e => setNewStation({...newStation, has_loop: e.target.checked})}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
                />
                <label htmlFor="hasLoop" className="text-sm text-slate-300">Has Loop Line</label>
              </div>
              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => setShowStationModal(false)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAddStation}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition-colors"
                >
                  Add Station
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showManageStationsModal && rawNetworkData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-2xl shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Activity size={24} className="text-purple-400" /> Manage Station Loops
                </h3>
                <button onClick={() => setShowManageStationsModal(false)} className="text-slate-400 hover:text-white">
                    <X size={24} />
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                {rawNetworkData.stations.map((station: any) => (
                    <div key={station.id} className="flex items-center justify-between bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                        <div>
                            <p className="text-white font-bold text-sm">{station.name}</p>
                            <p className="text-xs text-slate-500 font-mono">{station.id} • {station.distance_km} km</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`text-xs font-bold px-2 py-1 rounded ${station.has_loop ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
                                {station.has_loop ? 'Has Loop' : 'No Loop'}
                            </span>
                            <button
                                onClick={() => handleUpdateStationLoop(station.id, !station.has_loop)}
                                className={`p-2 rounded-lg transition-colors ${
                                    station.has_loop 
                                    ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' 
                                    : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                                }`}
                                title={station.has_loop ? "Remove Loop" : "Add Loop"}
                            >
                                {station.has_loop ? <X size={16} /> : <CheckCircle2 size={16} />}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
                <button 
                  onClick={() => setShowManageStationsModal(false)}
                  className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg transition-colors"
                >
                  Done
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
