import React, { useState } from 'react';
import { Activity, Clock, Cpu, FileCheck, Layers, Train, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Sidebar from "../components/Navbar";

// Hardcoded Data from abc.txt
const OPTIMIZATION_RESULTS = {
  meta: {
    status: "Optimal",
    objectiveValue: 10.0,
    enumeratedNodes: 127,
    totalIterations: 4015,
    cpuTime: 4.32,
    wallClockTime: 4.35,
    totalTrains: 2902,
    optimizedTrains: 10
  },
  acceptedTrains: [
    "F_ABKPKJMS19082025211308",
    "F_ACTRKSNK03082025063955",
    "F_ACTRKSNK05082025092959",
    "F_ACTRKSNK07082025152555",
    "F_ACTRKSNK09082025124138",
    "F_ACTRKSNK10082025123252",
    "F_ACTRKSNK18082025104249",
    "F_ACTRMGPV02082025090338",
    "F_ACTRMGPV06082025102639",
    "F_ACTRMGPV07082025123627"
  ],
  schedules: {
    "F_ABKPKJMS19082025211308": [
      { block: "GTLM-VZM", path: "GTLM->VZM", entry: 182.51, exit: 185.02 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 675.23, exit: 675.76 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 675.76, exit: 676.28 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 696.11, exit: 696.88 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 711.10, exit: 712.55 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 719.48, exit: 720.00 }
    ],
    "F_ACTRKSNK03082025063955": [
      { block: "KBM-TIU", path: "KBM ->TIU", entry: 679.00, exit: 679.79 },
      { block: "TIU-ULM", path: "TIU ->ULM", entry: 679.79, exit: 680.27 },
      { block: "ULM-CHE", path: "ULM ->CHE", entry: 680.27, exit: 680.94 },
      { block: "CHE-DUSI", path: "CHE ->DUSI", entry: 680.94, exit: 681.96 },
      { block: "DUSI-PDU", path: "DUSI->PDU", entry: 681.96, exit: 682.67 },
      { block: "PDU-SGDM", path: "PDU ->SGDM", entry: 682.67, exit: 683.11 },
      { block: "SGDM-CPP", path: "SGDM->CPP", entry: 683.11, exit: 684.10 },
      { block: "CPP-GVI", path: "CPP ->GVI", entry: 684.10, exit: 685.06 },
      { block: "GVI-NML", path: "GVI ->NML", entry: 685.06, exit: 685.42 },
      { block: "NML-VZM", path: "NML ->VZM", entry: 685.42, exit: 688.28 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 688.28, exit: 688.81 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 688.81, exit: 689.34 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 689.34, exit: 690.11 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 718.55, exit: 720.00 }
    ],
    "F_ACTRKSNK05082025092959": [
      { block: "PUN-NWP", path: "PUN ->NWP", entry: 55.00, exit: 56.09 },
      { block: "NWP-KBM", path: "NWP ->KBM", entry: 56.09, exit: 56.93 },
      { block: "KBM-TIU", path: "KBM ->TIU", entry: 56.93, exit: 57.72 },
      { block: "TIU-ULM", path: "TIU ->ULM", entry: 57.72, exit: 58.20 },
      { block: "ULM-CHE", path: "ULM ->CHE", entry: 58.20, exit: 58.87 },
      { block: "CHE-DUSI", path: "CHE ->DUSI", entry: 58.87, exit: 59.89 },
      { block: "DUSI-PDU", path: "DUSI->PDU", entry: 59.89, exit: 60.60 },
      { block: "SGDM-CPP", path: "SGDM->CPP", entry: 60.60, exit: 61.59 },
      { block: "CPP-GVI", path: "CPP ->GVI", entry: 229.08, exit: 230.04 },
      { block: "GVI-NML", path: "GVI ->NML", entry: 230.04, exit: 230.40 },
      { block: "NML-VZM", path: "NML ->VZM", entry: 236.09, exit: 238.95 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 238.95, exit: 239.48 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 682.28, exit: 682.81 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 702.88, exit: 703.65 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 703.65, exit: 705.10 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 712.96, exit: 713.48 }
    ],
    "F_ACTRKSNK07082025152555": [
      { block: "PDU-SGDM", path: "PDU ->SGDM", entry: 215.19, exit: 215.63 },
      { block: "SGDM-CPP", path: "SGDM->CPP", entry: 216.18, exit: 217.17 },
      { block: "CPP-GVI", path: "CPP ->GVI", entry: 223.11, exit: 224.08 },
      { block: "GVI-NML", path: "GVI ->NML", entry: 224.08, exit: 224.43 },
      { block: "NML-VZM", path: "NML ->VZM", entry: 228.23, exit: 231.09 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 245.48, exit: 669.23 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 669.23, exit: 669.76 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 670.23, exit: 671.01 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 671.01, exit: 672.46 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 672.46, exit: 672.98 },
      { block: "KBM-TIU", path: "KBM ->TIU", entry: 672.98, exit: 673.76 },
      { block: "TIU-ULM", path: "TIU ->ULM", entry: 673.76, exit: 674.24 },
      { block: "ULM-CHE", path: "ULM ->CHE", entry: 674.24, exit: 674.91 },
      { block: "CHE-DUSI", path: "CHE ->DUSI", entry: 674.91, exit: 675.94 }
    ],
    "F_ACTRKSNK09082025124138": [
      { block: "PUN-NWP", path: "PUN ->NWP", entry: 95.00, exit: 96.09 },
      { block: "NWP-KBM", path: "NWP ->KBM", entry: 96.09, exit: 96.93 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 96.93, exit: 97.46 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 97.46, exit: 98.23 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 98.23, exit: 99.68 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 665.94, exit: 666.46 }
    ],
    "F_ACTRKSNK10082025123252": [
      { block: "PUN-NWP", path: "PUN ->NWP", entry: 718.91, exit: 720.00 }
    ],
    "F_ACTRKSNK18082025104249": [
      { block: "PUN-NWP", path: "PUN ->NWP", entry: 201.09, exit: 202.19 },
      { block: "NWP-KBM", path: "NWP ->KBM", entry: 202.19, exit: 203.03 },
      { block: "KBM-TIU", path: "KBM ->TIU", entry: 203.03, exit: 203.81 },
      { block: "TIU-ULM", path: "TIU ->ULM", entry: 208.68, exit: 209.16 },
      { block: "ULM-CHE", path: "ULM ->CHE", entry: 209.35, exit: 210.02 },
      { block: "CHE-DUSI", path: "CHE ->DUSI", entry: 214.04, exit: 215.07 },
      { block: "DUSI-PDU", path: "DUSI->PDU", entry: 215.07, exit: 215.77 },
      { block: "CPP-GVI", path: "CPP ->GVI", entry: 217.15, exit: 218.11 },
      { block: "GVI-NML", path: "GVI ->NML", entry: 218.11, exit: 218.47 },
      { block: "NML-VZM", path: "NML ->VZM", entry: 220.36, exit: 223.23 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 223.23, exit: 223.76 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 223.76, exit: 224.28 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 224.28, exit: 225.06 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 657.97, exit: 659.41 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 659.41, exit: 659.94 }
    ],
    "F_ACTRMGPV02082025090338": [
      { block: "TIU-ULM", path: "TIU ->ULM", entry: 203.20, exit: 203.68 },
      { block: "ULM-CHE", path: "ULM ->CHE", entry: 203.68, exit: 204.35 },
      { block: "CHE-DUSI", path: "CHE ->DUSI", entry: 208.02, exit: 209.04 },
      { block: "DUSI-PDU", path: "DUSI->PDU", entry: 209.04, exit: 209.75 },
      { block: "PDU-SGDM", path: "PDU ->SGDM", entry: 209.75, exit: 210.19 },
      { block: "SGDM-CPP", path: "SGDM->CPP", entry: 210.19, exit: 211.18 },
      { block: "CPP-GVI", path: "CPP ->GVI", entry: 211.18, exit: 212.15 },
      { block: "GVI-NML", path: "GVI ->NML", entry: 212.15, exit: 212.50 },
      { block: "NML-VZM", path: "NML ->VZM", entry: 212.50, exit: 215.36 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 215.36, exit: 215.89 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 215.89, exit: 216.42 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 216.42, exit: 217.87 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 217.87, exit: 653.41 }
    ],
    "F_ACTRMGPV06082025102639": [
      { block: "GTLM-VZM", path: "GTLM->VZM", entry: 175.00, exit: 177.51 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 204.73, exit: 205.26 }
    ],
    "F_ACTRMGPV07082025123627": [
      { block: "PUN-NWP", path: "PUN ->NWP", entry: 195.00, exit: 196.09 },
      { block: "NWP-KBM", path: "NWP ->KBM", entry: 196.09, exit: 196.93 },
      { block: "KBM-TIU", path: "KBM ->TIU", entry: 196.93, exit: 197.72 },
      { block: "TIU-ULM", path: "TIU ->ULM", entry: 197.72, exit: 198.20 },
      { block: "VZM-KUK", path: "VZM ->KUK", entry: 198.20, exit: 198.73 },
      { block: "KUK-ALM", path: "KUK ->ALM", entry: 198.73, exit: 199.26 },
      { block: "ALM-KPL", path: "ALM ->KPL", entry: 199.26, exit: 200.03 },
      { block: "KPL-KTV", path: "KPL ->KTV", entry: 200.03, exit: 201.48 },
      { block: "KTV-PDT", path: "KTV ->PDT", entry: 201.48, exit: 202.00 },
      { block: "CHE-DUSI", path: "CHE ->DUSI", entry: 202.00, exit: 203.02 },
      { block: "DUSI-PDU", path: "DUSI->PDU", entry: 203.02, exit: 203.73 },
      { block: "PDU-SGDM", path: "PDU ->SGDM", entry: 203.73, exit: 204.17 },
      { block: "SGDM-CPP", path: "SGDM->CPP", entry: 204.17, exit: 205.16 }
    ]
  }
};

const OptimizationResults = () => {
  const [selectedTrain, setSelectedTrain] = useState<string | null>(OPTIMIZATION_RESULTS.acceptedTrains[0]);

  return (
    <div className="flex h-screen bg-[#0B1121] overflow-hidden">
      
      <Sidebar />
      
      <main className="flex-1 flex flex-col h-full overflow-hidden p-6 gap-6 w-full">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Optimization Results</h1>
          <p className="text-slate-400">Analysis of MILP solver output for freight train scheduling</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            icon={<Activity className="text-green-400" />} 
            label="Optimization Status" 
            value={OPTIMIZATION_RESULTS.meta.status} 
            color="bg-green-500/10 border-green-500/20 text-green-400"
          />
          <StatCard 
            icon={<Layers className="text-blue-400" />} 
            label="Objective Value" 
            value={OPTIMIZATION_RESULTS.meta.objectiveValue.toString()} 
            color="bg-blue-500/10 border-blue-500/20 text-blue-400"
          />
          <StatCard 
            icon={<Clock className="text-orange-400" />} 
            label="Wall Clock Time" 
            value={`${OPTIMIZATION_RESULTS.meta.wallClockTime}s`} 
            color="bg-orange-500/10 border-orange-500/20 text-orange-400"
          />
          <StatCard 
            icon={<Cpu className="text-purple-400" />} 
            label="Total Iterations" 
            value={OPTIMIZATION_RESULTS.meta.totalIterations.toLocaleString()} 
            color="bg-purple-500/10 border-purple-500/20 text-purple-400"
          />
        </div>

        {/* Content Area */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
          
          {/* Train List */}
          <div className="lg:col-span-1 bg-[#151b2e] rounded-xl border border-slate-800 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-900/50">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Train size={18} className="text-blue-400" />
                  Accepted Trains
                </h3>
                <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full border border-blue-500/30">
                  {OPTIMIZATION_RESULTS.acceptedTrains.length} / {OPTIMIZATION_RESULTS.meta.totalTrains}
                </span>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
              {OPTIMIZATION_RESULTS.acceptedTrains.map((trainId) => (
                <button
                  key={trainId}
                  onClick={() => setSelectedTrain(trainId)}
                  className={`w-full text-left p-3 rounded-lg border transition-all duration-200 group relative overflow-hidden ${
                    selectedTrain === trainId 
                      ? 'bg-blue-600/10 border-blue-500/50 text-white' 
                      : 'bg-slate-800/30 border-slate-700/50 text-slate-400 hover:bg-slate-800/80 hover:border-slate-600'
                  }`}
                >
                  {selectedTrain === trainId && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-l-lg" />
                  )}
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-md ${selectedTrain === trainId ? 'bg-blue-500/20 text-blue-300' : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700 group-hover:text-slate-300'}`}>
                      <Train size={16} />
                    </div>
                    <div>
                      <div className="font-mono text-sm font-medium truncate w-48" title={trainId}>{trainId}</div>
                      <div className="text-xs text-slate-500 mt-1">
                        {OPTIMIZATION_RESULTS.schedules[trainId as keyof typeof OPTIMIZATION_RESULTS.schedules]?.length} Blocks
                      </div>
                    </div>
                    {selectedTrain === trainId && <ArrowRight size={16} className="ml-auto text-blue-400" />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Schedule Details */}
          <div className="lg:col-span-2 bg-[#151b2e] rounded-xl border border-slate-800 flex flex-col overflow-hidden">
            {selectedTrain ? (
              <>
                <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-white">Schedule Details</h3>
                    <p className="text-xs text-slate-400 font-mono mt-1">{selectedTrain}</p>
                  </div>
                  <div className="flex gap-4 text-xs font-mono text-slate-400">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      Entry Time
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-rose-500" />
                      Exit Time
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <div className="relative">
                    {/* Timeline Line */}
                    <div className="absolute left-[165px] top-4 bottom-4 w-0.5 bg-slate-800" />

                    <div className="space-y-4">
                      {OPTIMIZATION_RESULTS.schedules[selectedTrain as keyof typeof OPTIMIZATION_RESULTS.schedules].map((block: any, idx: number) => (
                        <div key={idx} className="relative flex items-center group">
                          
                          {/* Time Info Left */}
                          <div className="w-[150px] flex flex-col items-end pr-6 text-right">
                            <span className="text-emerald-400 font-mono text-sm font-medium">{block.entry.toFixed(2)}</span>
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider">Entry</span>
                          </div>

                          {/* Node Point */}
                          <div className="z-10 w-8 h-8 rounded-full bg-[#151b2e] border-2 border-slate-700 group-hover:border-blue-500 transition-colors flex items-center justify-center shrink-0">
                            <div className="w-2 h-2 rounded-full bg-slate-700 group-hover:bg-blue-500 transition-colors" />
                          </div>

                          {/* Block Info Right */}
                          <div className="flex-1 ml-6 bg-slate-800/30 rounded-lg border border-slate-700/50 p-3 hover:bg-slate-800/50 transition-colors">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="text-slate-200 font-medium">{block.block}</h4>
                                <p className="text-xs text-slate-500 mt-0.5 font-mono">{block.path}</p>
                              </div>
                              <div className="text-right">
                                <span className="text-rose-400 font-mono text-sm font-medium">{block.exit.toFixed(2)}</span>
                                <div className="text-[10px] text-slate-500 uppercase tracking-wider">Exit</div>
                              </div>
                            </div>
                            
                            {/* Visual Duration Bar */}
                            <div className="mt-2 h-1.5 w-full bg-slate-700/30 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-emerald-500/50 to-rose-500/50 w-full" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                <Train size={48} className="mb-4 opacity-20" />
                <p>Select a train to view detailed schedule</p>
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
};

const StatCard = ({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: string, color: string }) => (
  <motion.div 
    whileHover={{ y: -2 }}
    className={`p-4 rounded-xl border bg-[#151b2e] border-slate-800 flex items-center gap-4`}
  >
    <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
      {icon}
    </div>
    <div>
      <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">{label}</p>
      <p className="text-white text-xl font-bold mt-0.5">{value}</p>
    </div>
  </motion.div>
);

export default OptimizationResults;
