// CorridorMapRenderer.tsx
import React, { useEffect, useMemo, useRef, useState } from "react"
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2 } from "lucide-react"
// import LoopLineEditor from "../components/EditorCorridor"
// import type { LoopLine } from "../components/EditorCorridor"


interface RailwayTopology {
  section_id: string;
  name: string;
  renderHints: {
    km_to_px: number;
    panel_px_height: number;
    track_lane_y: Record<string, number>;
    colors: Record<string, string>;
  };
  tracks: Array<{
    id: string;
    description: string;
    style: { width_px: number; color: string };
  }>;
  nodes: Array<{
    id: string;
    type: string;
    km: number;
    coords: { x: number; y: number };
    label?: string;
    code?: string;
    name?: string;
    platforms?: Array<{
      id: string;
      faces: string[];
      start_km: number;
      end_km: number;
      label: string;
    }>;
    current_aspect?: string;
    direction?: string;
    icon?: string;
    track_id?: string;
    geometry?: { points: Array<{ x: number; y: number }> };
  }>;
  edges: Array<{
    id: string;
    from: string;
    to: string;
    track_id: string;
    geometry: { polyline: Array<[number, number]> };
  }>;
}

interface Train {
  id: string;
  name: string;
  trackId: string;
  km: number;
  speed: number; // km per tick
  direction: "up" | "down";
  type: "express" | "local" | "goods";
}

export default function CorridorMapRenderer() {
  const [data, setData] = useState<RailwayTopology | null>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [trains, setTrains] = useState<Train[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Loop editor state
  // const [loopLines, setLoopLines] = useState<LoopLine[]>([]);
  // const [loopEditCount, setLoopEditCount] = useState(0);

  useEffect(() => {
    fetch("/section/HWH-BWN-SECTION.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then((jsonData) => {
        if (!jsonData.nodes || !jsonData.edges) {
          throw new Error("Invalid topology data: missing nodes or edges");
        }
        setData(jsonData);
        setScale(1.2);

        // Initialize simulated trains (demo)
        setTrains([]);
      })
      .catch((err) => {
        console.error("Failed to load topology:", err);
        setError(err.message);
      });
  }, []);

  // Train simulation
  useEffect(() => {
    if (!data) return;
    const interval = setInterval(() => {
      setTrains((prev) =>
        prev.map((t) => {
          let newKm = t.km + (t.direction === "down" ? t.speed : -t.speed);
          if (newKm > 110) newKm = 0;
          if (newKm < 0) newKm = 110;
          return { ...t, km: newKm };
        })
      );
    }, 50);
    return () => clearInterval(interval);
  }, [data]);

  // Pan/drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const handleMouseUp = () => setIsDragging(false);
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setScale((s) => Math.min(5, Math.max(0.2, s * delta)));
    }
  };

  const toggleFullScreen = () => {
    if (!isFullScreen) {
      setIsFullScreen(true);
      // Calculate center after render
      setTimeout(() => {
        if (containerRef.current && data) {
          const { clientWidth, clientHeight } = containerRef.current;
          const mapHeight = data.renderHints?.panel_px_height || 500;
          const mapWidth = (Math.max(...(data.nodes || []).map((n) => n.km || 0), 110) * kmToPxRaw) + 200;

          // Center vertically
          const newPanY = (clientHeight - mapHeight) / 2;
          // Center horizontally if map is smaller than screen, else start at 0
          const newPanX = mapWidth < clientWidth ? (clientWidth - mapWidth) / 2 : 0;

          setPan({ x: newPanX, y: newPanY });
          setScale(1);
        }
      }, 100);
    } else {
      setIsFullScreen(false);
      setScale(1);
      setPan({ x: 0, y: 0 });
    }
  };

  // expose common conversion fns (uses data.renderHints)
  const kmToPxRaw = (data?.renderHints?.km_to_px ?? 10) * 3;
  const getX = (km: number) => (km || 0) * kmToPxRaw + 100;
  const getKm = (px: number) => (px - 100) / kmToPxRaw;

  // Memoize static elements
  const staticMapElements = useMemo(() => {
    if (!data) return null;

    const { km_to_px, track_lane_y, colors } = data.renderHints || { km_to_px: 10, track_lane_y: {}, colors: {} };
    const baseKmToPx = (km_to_px || 10) * 3;
    const innerGetX = (km: number) => (km || 0) * baseKmToPx + 100;
    const svgHeight = data.renderHints?.panel_px_height || 600;
    const maxKm = Math.max(...(data.nodes || []).map((n) => n.km || 0), 110);

    // Helper to draw sleepers
    const drawSleepers = (x1: number, y1: number, x2: number, y2: number) => {
      const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
      const count = Math.floor(length / 10); // Sleeper every 10px
      const sleepers = [];
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const sx = x1 + (x2 - x1) * t;
        const sy = y1 + (y2 - y1) * t;
        sleepers.push(
          <line
            key={`sleeper-${sx}-${sy}`}
            x1={sx}
            y1={sy - 4}
            x2={sx}
            y2={sy + 4}
            stroke="#5c4033" // Wooden/Concrete sleeper color
            strokeWidth={2}
            opacity={0.6}
          />
        );
      }
      return sleepers;
    };

    // Helper to draw sleepers on a Bezier curve
    const drawBezierSleepers = (x1: number, y1: number, x2: number, y2: number, cp1x: number, cp1y: number, cp2x: number, cp2y: number) => {
      const sleepers = [];
      const chord = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
      if (chord < 1) return [];
      const steps = Math.floor(chord / 10); 
      
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const it = 1 - t;
        // Cubic Bezier
        const sx = it*it*it*x1 + 3*it*it*t*cp1x + 3*it*t*t*cp2x + t*t*t*x2;
        const sy = it*it*it*y1 + 3*it*it*t*cp1y + 3*it*t*t*cp2y + t*t*t*y2;
        
        // Tangent
        const tx = 3*it*it*(cp1x - x1) + 6*it*t*(cp2x - cp1x) + 3*t*t*(x2 - cp2x);
        const ty = 3*it*it*(cp1y - y1) + 6*it*t*(cp2y - cp1y) + 3*t*t*(y2 - cp2y);
        const angle = Math.atan2(ty, tx) * 180 / Math.PI + 90;

        sleepers.push(
          <line
            key={`sleeper-bez-${i}`}
            x1={-6} y1={0} x2={6} y2={0}
            stroke="#5c4033"
            strokeWidth={2}
            opacity={0.6}
            transform={`translate(${sx}, ${sy}) rotate(${angle})`}
          />
        );
      }
      return sleepers;
    };

    return (
      <>
        {/* KM Markers - Every 1km */}
        {Array.from({ length: Math.ceil(maxKm) }).map((_, i) => {
          const km = i;
          const x = innerGetX(km);
          return (
            <g key={`km-${km}`}>
              <line x1={x} y1={svgHeight - 30} x2={x} y2={svgHeight - 10} stroke="#475569" strokeWidth={1} />
              <text x={x} y={svgHeight - 2} fill="#64748b" fontSize="8" textAnchor="middle" fontFamily="monospace">
                {km}
              </text>
            </g>
          );
        })}

        {/* Edges with curves - Main Track Rendering */}
        {data.edges?.map((edge) => {
          const pts = edge.geometry?.polyline;
          if (!pts || pts.length < 2) return null;
          const pStart = pts[0];
          const pEnd = pts[pts.length - 1];
          const x1 = innerGetX(pStart[0]);
          const x2 = innerGetX(pEnd[0]);
          const y1 = track_lane_y[edge.track_id] ?? pStart[1];
          const y2 = track_lane_y[edge.track_id] ?? pEnd[1];
          
          // Control points for S-curve
          const cp1x = x1 + (x2 - x1) * 0.5;
          const cp1y = y1;
          const cp2x = x2 - (x2 - x1) * 0.5;
          const cp2y = y2;

          const pathD = `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`;
          
          const trackDef = data.tracks?.find((t) => t.id === edge.track_id);
          const color = trackDef ? colors[trackDef.style.color] || "#94a3b8" : "#94a3b8";
          const width = (trackDef?.style.width_px || 4);

          return (
            <g key={edge.id}>
               {/* Sleepers - Subtle Texture */}
               {drawBezierSleepers(x1, y1, x2, y2, cp1x, cp1y, cp2x, cp2y)}

              {/* Rail - Outer (Ballast/Shadow) */}
              <path d={pathD} stroke="#1e293b" strokeWidth={width + 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              {/* Rail - Inner (Metallic) */}
              <path d={pathD} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}

        {/* Switches / crossovers - Improved rendering */}
        {data.nodes
          ?.filter((n) => n.type === "switch" || n.type === "crossover" || n.type === "chord-turnout")
          .map((sw) => {
            if (!sw.geometry?.points) return null;
            const pts = sw.geometry.points.map((p) => ({ x: innerGetX(p.x), y: p.y }));
            let d = "";
            // Use Quadratic Bezier for smoother turnout curves
            if (pts.length === 3) d = `M ${pts[0].x} ${pts[0].y} Q ${pts[1].x} ${pts[1].y} ${pts[2].x} ${pts[2].y}`;
            else d = pts.map((p, i) => (i === 0 ? "M" : "L") + ` ${p.x} ${p.y}`).join(" ");
            
            return (
              <g key={sw.id}>
                <path d={d} stroke="#334155" strokeWidth={6} fill="none" strokeLinecap="round" />
                <path d={d} fill="none" stroke="#f59e0b" strokeWidth={3} strokeLinecap="round" />
                {/* Point Machine Box */}
                <rect x={pts[1].x - 5} y={pts[1].y - 5} width={10} height={10} fill="#1e293b" stroke="#94a3b8" strokeWidth={1} />
              </g>
            );
          })}

        {/* Signals - Improved Realistic Rendering */}
              {[
                ...(data.nodes?.filter((n) => n.type === "signal" || n.type === "starter") || []),
                ...(data.intermediate_signals || [])
              ].map((signal) => {
                  const x = getX(signal.km);
                  const trackY = signal.track_id && data.renderHints?.track_lane_y?.[signal.track_id];
                  const y = trackY !== undefined ? trackY : (signal.coords?.y || 0);
                  const isGreen = signal.current_aspect === "GREEN";
                  const isRed = signal.current_aspect === "RED";
                  const isYellow = signal.current_aspect === "YELLOW";
                  const isDoubleYellow = signal.current_aspect === "DOUBLE_YELLOW";
                  
                  let fillColor = "#333";
                  let glowColor = "transparent";
                  
                  if (isGreen) {
                    fillColor = "#10b981";
                    glowColor = "rgba(16, 185, 129, 0.8)";
                  } else if (isRed) {
                    fillColor = "#ef4444";
                    glowColor = "rgba(239, 68, 68, 0.8)";
                  } else if (isYellow) {
                    fillColor = "#f59e0b";
                    glowColor = "rgba(245, 158, 11, 0.8)";
                  } else if (isDoubleYellow) {
                    fillColor = "#f59e0b";
                    glowColor = "rgba(245, 158, 11, 0.8)";
                  }

                  const isUp = signal.direction === "up";
                  const poleHeight = 25;
                  const poleY2 = isUp ? -poleHeight : poleHeight;
                  const headCy = isUp ? -poleHeight : poleHeight;
                  const labelY = isUp ? -poleHeight - 14 : poleHeight + 16;
                  
                  // Signal Head Box
                  const headWidth = 14;
                  const headHeight = isDoubleYellow ? 34 : 24;
                  const headY = isUp ? headCy - headHeight/2 : headCy - headHeight/2;

                  return (
                    <g key={signal.id} transform={`translate(${x}, ${y})`}>
                      {/* Pole Base */}
                      <circle cx={0} cy={0} r={3} fill="#64748b" />
                      
                      {/* Pole */}
                      <line x1={0} y1={0} x2={0} y2={poleY2} stroke="#94a3b8" strokeWidth={3} />
                      
                      {/* Signal Head Background */}
                      <rect 
                        x={-headWidth/2} 
                        y={headY} 
                        width={headWidth} 
                        height={headHeight} 
                        rx={4} 
                        fill="#1e293b" 
                        stroke="#475569" 
                        strokeWidth={1} 
                      />
                      
                      {/* Signal Aspects */}
                      {isDoubleYellow ? (
                        <>
                           <circle cx={0} cy={headCy - 6} r={4} fill={fillColor} filter="url(#glow)" opacity={0.9} />
                           <circle cx={0} cy={headCy + 6} r={4} fill={fillColor} filter="url(#glow)" opacity={0.9} />
                        </>
                      ) : (
                        <circle cx={0} cy={headCy} r={5} fill={fillColor} filter="url(#glow)" opacity={0.9} />
                      )}
                      
                      {/* Signal Hood (Visor) */}
                      <path d={`M -5 ${headCy - 6} L 5 ${headCy - 6} L 0 ${headCy - 10} Z`} fill="#0f172a" />

                      {/* Signal Label */}
                      <text x={0} y={labelY} fontSize="8" fill="#cbd5e1" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                        {(signal.label || signal.signal_id || signal.id)?.split("_").pop()}
                      </text>
                    </g>
                  );
                })}

        {/* Stations & Platforms - Improved Layout */}
{data.nodes
  ?.filter((n) => n.type === "station")
  .map((station) => {
    const stationX = innerGetX(station.km);
    return (
      <g key={station.id}>
        {/* Station Vertical Line - Removed full height line, just a small marker */}
        <line
          x1={stationX}
          y1={20}
          x2={stationX}
          y2={40}
          stroke="#475569"
          strokeWidth={1}
          strokeDasharray="4 4"
          opacity={0.5}
        />

        {/* Station Name Board - Indian Railway Style (Yellow with Black Text) */}
        <g transform={`translate(${stationX}, 25)`}>
          {/* Pole */}
          <line x1={0} y1={0} x2={0} y2={15} stroke="#64748b" strokeWidth={2} />
          
          {/* Board */}
          <rect
            x={-40}
            y={-10}
            width={80}
            height={20}
            rx={2}
            fill="#facc15" // Yellow
            stroke="#000"
            strokeWidth={1}
          />
          
          {/* Station Code */}
          <text
            x={0}
            y={4}
            fill="#000"
            fontSize="12"
            fontWeight="bold"
            textAnchor="middle"
            fontFamily="sans-serif"
          >
            {station.code}
          </text>
        </g>

        {/* Station Name Label below */}
        <text
          x={stationX}
          y={55}
          fill="#94a3b8"
          fontSize="10"
          textAnchor="middle"
          fontFamily="sans-serif"
        >
          {station.name}
        </text>

        {station.platforms?.map((platform) => {
          const startX = innerGetX(platform.start_km);
          const endX = innerGetX(platform.end_km);
          const width = Math.max(endX - startX, 40);

          // Determine track association
          const trackId = platform.faces?.[0] ?? null;
          const trackY = (trackId && track_lane_y[trackId]) || 0;
          
          // Platform positioning logic:
          // If track is "Up" (usually T2, L2), platform is below.
          // If track is "Down" (usually T1, L1), platform is above.
          // This is a heuristic; real data might specify side.
          const isUp = trackId?.includes("2") || trackId?.includes("4"); 
          const platY = isUp ? trackY + 12 : trackY - 20; // Closer to track

          return (
            <g key={platform.id}>
              {/* Platform Surface */}
              <rect
                x={startX}
                y={platY}
                width={width}
                height={14}
                fill="#334155"
                stroke="#475569"
                strokeWidth={1}
                rx={2}
              />
              {/* Platform Texture (Hatching) */}
              <path
                d={`M ${startX} ${platY} L ${startX + 5} ${platY + 14} M ${startX + 10} ${platY} L ${startX + 15} ${platY + 14} M ${startX + 20} ${platY} L ${startX + 25} ${platY + 14}`}
                stroke="#475569"
                strokeWidth={0.5}
                opacity={0.3}
              />
              
              {/* Safety Line (Yellow Strip) */}
              <line
                x1={startX + 2}
                y1={isUp ? platY + 2 : platY + 12} // Near the track edge
                x2={startX + width - 2}
                y2={isUp ? platY + 2 : platY + 12}
                stroke="#fbbf24"
                strokeWidth={2}
                strokeDasharray="4 2"
              />
              
              {/* Platform Label */}
              <text
                x={startX + width / 2}
                y={platY + 10}
                fontSize="9"
                fill="#e2e8f0"
                textAnchor="middle"
                fontWeight="bold"
                style={{ textShadow: "0px 1px 2px #000" }}
              >
                {platform.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  })}

      </>
    );
    // NOTE: lint rule - depend only on data
  }, [data]);

  if (error)
    return (
      <div className="flex items-center justify-center h-full text-red-400 bg-[#050505] p-4">
        <div className="text-center">
          <p className="font-bold">Error Loading Map</p>
          <p className="text-sm opacity-70">{error}</p>
        </div>
      </div>
    );

  if (!data)
    return (
      <div className="flex items-center justify-center h-full text-slate-400 bg-[#050505]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p>Loading Railway Topology...</p>
        </div>
      </div>
    );

  // calculated sizes
  const svgWidth = Math.max(...(data.nodes || []).map((n) => n.km || 0), 110) * kmToPxRaw + 200;
  const svgHeight = data.renderHints?.panel_px_height || 600;

  // Helper: interpolate train Y from edges
  const getTrainPosition = (km: number, trackId: string) => {
    if (!data.edges) return { x: getX(km), y: 0 };
    const edges = data.edges.filter((e) => e.track_id === trackId);
    for (const edge of edges) {
      const pts = edge.geometry?.polyline;
      if (!pts || pts.length < 2) continue;
      const pStart = pts[0];
      const pEnd = pts[pts.length - 1];
      const minKm = Math.min(pStart[0], pEnd[0]);
      const maxKm = Math.max(pStart[0], pEnd[0]);
      if (km >= minKm && km <= maxKm) {
        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts[i];
          const p2 = pts[i + 1];
          const k1 = p1[0];
          const k2 = p2[0];
          if ((km >= k1 && km <= k2) || (km >= k2 && km <= k1)) {
            const ratio = k2 === k1 ? 0 : (km - k1) / (k2 - k1);
            const y = p1[1] + (p2[1] - p1[1]) * ratio;
            return { x: getX(km), y };
          }
        }
      }
    }
    return { x: getX(km), y: data.renderHints?.track_lane_y?.[trackId] || 0 };
  };

  return (
    <div
      className={`relative bg-[#020408] overflow-hidden border border-slate-800 shadow-2xl flex flex-col select-none transition-all duration-300 ${
        isFullScreen ? "fixed inset-0 z-50 rounded-none" : "w-full h-full rounded-xl"
      }`}
    >
      {/* Controls */}
      <div className="absolute top-4 right-4 z-30 flex gap-2 bg-slate-900/90 backdrop-blur p-1.5 rounded-lg border border-slate-700 shadow-xl">
        <button onClick={() => setScale((s) => Math.max(0.2, s - 0.2))} className="p-2 hover:bg-slate-700 rounded text-slate-300 transition-colors" title="Zoom Out">
          <ZoomOut size={18} />
        </button>

        <div className="w-12 flex items-center justify-center text-xs font-mono text-blue-400 border-x border-slate-700/50">{Math.round(scale * 100)}%</div>

        <button onClick={() => setScale((s) => Math.min(5, s + 0.2))} className="p-2 hover:bg-slate-700 rounded text-slate-300 transition-colors" title="Zoom In">
          <ZoomIn size={18} />
        </button>

        <button
          onClick={() => {
            setScale(1);
            setPan({ x: 0, y: 0 });
          }}
          className="p-2 hover:bg-slate-700 rounded text-slate-300 transition-colors border-l border-slate-700/50 ml-1"
          title="Reset View"
        >
          <RotateCcw size={18} />
        </button>

        <button onClick={toggleFullScreen} className="p-2 hover:bg-blue-600 bg-slate-800 rounded text-white transition-colors border-l border-slate-700/50 ml-1 shadow-lg" title={isFullScreen ? "Exit Full Screen" : "Full Screen"}>
          {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>

      {/* Header */}
      <div className="absolute top-4 left-4 z-30 bg-slate-900/90 backdrop-blur px-4 py-2.5 rounded-lg border border-slate-700 shadow-xl border-l-4 border-l-blue-600">
        <h2 className="text-white font-bold text-sm tracking-wide uppercase">{data.name}</h2>
        <div className="flex items-center gap-2 mt-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <p className="text-[10px] text-slate-400 font-mono">{data.section_id} • LIVE MONITORING</p>
        </div>
      </div>

      {/* Debug / Legend */}
      {/* <div className="absolute bottom-16 left-4 z-30 text-[10px] text-slate-600 font-mono pointer-events-none">
        Nodes: {data.nodes?.length || 0} | Edges: {data.edges?.length || 0} | Trains: {trains.length} | Loop Edits: {loopEditCount}
      </div> */}

      <div className="absolute bottom-4 left-4 z-30 bg-slate-900/90 backdrop-blur px-3 py-2 rounded-lg border border-slate-700 shadow-xl text-[10px] text-slate-400 flex gap-4">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#cfcfcf]"></span> Main Line
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#9fb8c8]"></span> Loop Line
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-500"></span> Signal Clear
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500"></span> Signal Stop
        </div>
      </div>

      {/* Map area (pan+zoom applied here) */}
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden cursor-grab active:cursor-grabbing relative"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: "0 0",
            transition: isDragging ? "none" : "transform 0.1s ease-out",
            width: svgWidth,
            height: svgHeight,
          }}
          className="will-change-transform"
        >
          {/* We render the loop editor and the SVG inside the same transformed container so coordinates match */}
          <div style={{ position: "relative", width: svgWidth, height: svgHeight }}>
            {/* LoopLineEditor is rendered above the map but inside the same transform so getX/getKm match */}
            <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              {/* pointerEvents none on wrapper to avoid blocking map unless editor elements set pointerEvents */}
             {/* <LoopLineEditor
  loops={loopLines}
  onChange={(updated, count) => {
    setLoopLines(updated);
    setLoopEditCount(count);
  }}
  getX={getX}
  getKm={getKm}
  initialEditCount={loopEditCount}
  editMode={true}
  trackLaneY={useMemo(() => {
    if (!data) return {};
    const trackIds = data.tracks.map(t => t.id);
    const laneY: Record<string, number> = {};
    trackIds.forEach((id, idx) => {
      laneY[id] = 40 + idx * 40; // 40px spacing per track
    });
    return laneY;
  }, [data])}
/> */}

            </div>

            {/* SVG map under the editor */}
            <svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="block">
              <defs>
                <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
                  <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#1a1a1a" strokeWidth="0.5" />
                </pattern>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              <rect width="100%" height="100%" fill="url(#grid)" />

              {staticMapElements}

              {/* Signals - Improved Realistic Rendering */}
              {data.nodes
                ?.filter((n) => n.type === "signal")
                .map((signal) => {
                  const x = getX(signal.km);
                  const trackY = signal.track_id && data.renderHints?.track_lane_y?.[signal.track_id];
                  const y = trackY !== undefined ? trackY : (signal.coords?.y || 0);
                  const isGreen = signal.current_aspect === "GREEN";
                  const isRed = signal.current_aspect === "RED";
                  const isYellow = signal.current_aspect === "YELLOW";
                  const isDoubleYellow = signal.current_aspect === "DOUBLE_YELLOW";
                  
                  let fillColor = "#333";
                  let glowColor = "transparent";
                  
                  if (isGreen) {
                    fillColor = "#10b981";
                    glowColor = "rgba(16, 185, 129, 0.8)";
                  } else if (isRed) {
                    fillColor = "#ef4444";
                    glowColor = "rgba(239, 68, 68, 0.8)";
                  } else if (isYellow) {
                    fillColor = "#f59e0b";
                    glowColor = "rgba(245, 158, 11, 0.8)";
                  } else if (isDoubleYellow) {
                    fillColor = "#f59e0b";
                    glowColor = "rgba(245, 158, 11, 0.8)";
                  }

                  const isUp = signal.direction === "up";
                  const poleHeight = 25;
                  const poleY2 = isUp ? -poleHeight : poleHeight;
                  const headCy = isUp ? -poleHeight : poleHeight;
                  const labelY = isUp ? -poleHeight - 14 : poleHeight + 16;
                  
                  // Signal Head Box
                  const headWidth = 14;
                  const headHeight = isDoubleYellow ? 34 : 24;
                  const headY = isUp ? headCy - headHeight/2 : headCy - headHeight/2;

                  return (
                    <g key={signal.id} transform={`translate(${x}, ${y})`}>
                      {/* Pole Base */}
                      <circle cx={0} cy={0} r={3} fill="#64748b" />
                      
                      {/* Pole */}
                      <line x1={0} y1={0} x2={0} y2={poleY2} stroke="#94a3b8" strokeWidth={3} />
                      
                      {/* Signal Head Background */}
                      <rect 
                        x={-headWidth/2} 
                        y={headY} 
                        width={headWidth} 
                        height={headHeight} 
                        rx={4} 
                        fill="#1e293b" 
                        stroke="#475569" 
                        strokeWidth={1} 
                      />
                      
                      {/* Signal Aspects */}
                      {isDoubleYellow ? (
                        <>
                           <circle cx={0} cy={headCy - 6} r={4} fill={fillColor} filter="url(#glow)" opacity={0.9} />
                           <circle cx={0} cy={headCy + 6} r={4} fill={fillColor} filter="url(#glow)" opacity={0.9} />
                        </>
                      ) : (
                        <circle cx={0} cy={headCy} r={5} fill={fillColor} filter="url(#glow)" opacity={0.9} />
                      )}
                      
                      {/* Signal Hood (Visor) */}
                      <path d={`M -5 ${headCy - 6} L 5 ${headCy - 6} L 0 ${headCy - 10} Z`} fill="#0f172a" />

                      {/* Signal Label */}
                      <text x={0} y={labelY} fontSize="8" fill="#cbd5e1" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                        {signal.label?.split("_").pop()}
                      </text>
                    </g>
                  );
                })}

              {/* Trains */}
              {trains.map((train) => {
                const pos = getTrainPosition(train.km, train.trackId);
                const color = train.type === "express" ? "#ef4444" : train.type === "local" ? "#3b82f6" : "#eab308";
                return (
                  <g key={train.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle r={14} fill={color} opacity={0.3} filter="url(#glow)" />
                    <rect x={-12} y={-7} width={24} height={14} rx={4} fill={color} stroke="#fff" strokeWidth={1.5} />
                    <text x={0} y={-12} fontSize="9" fill="#fff" textAnchor="middle" fontWeight="bold">
                      {train.name}
                    </text>
                    <path d={train.direction === "down" ? "M 5 -2 L 9 0 L 5 2" : "M -5 -2 L -9 0 L -5 2"} fill="#fff" />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
