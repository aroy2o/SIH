import { useEffect, useRef } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import type { JSX } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

gsap.registerPlugin(MotionPathPlugin);

export default function NCBTrackRenderer(): JSX.Element {
  const data = useSelector((state: RootState) => state.dashboard.stationData);
  const trains = data?.trains || [];
  const animRefs = useRef<Record<string, gsap.core.Tween | undefined>>({});

  // Start animations
  useEffect(() => {
    if (!data) return;

    const animMap: Record<string, gsap.core.Tween | undefined> = {};

    // We need to wait for DOM elements to be rendered
    setTimeout(() => {
      trains.forEach((train) => {
        const el = document.querySelector<SVGElement>(`#train-${train.displayId || train.id}`);
        const path = document.querySelector<SVGPathElement>(`#${train.pathId}`);

        if (!el || !path) return;

        // Kill existing tween if any
        if (animRefs.current[train.id]) {
             animRefs.current[train.id]?.kill();
        }

        const tween = gsap.to(el, {
          duration: 40,
          ease: "none",
          repeat: -1,
          motionPath: {
            path: `#${train.pathId}`,
            align: `#${train.pathId}`,
            autoRotate: true,
            alignOrigin: [0.5, 0.5],
          },
        });

        // Set initial progress
        tween.progress(train.progress);
        animMap[train.id] = tween;
      });

      animRefs.current = animMap;
    }, 100);

    return () => {
      Object.values(animMap).forEach((tw) => tw?.kill());
    };
  }, [data?.station]); // Re-run only if station changes (initial load)

  // Sync GSAP with Redux state updates
  useEffect(() => {
    if (!data) return;

    trains.forEach((t) => {
        const tw = animRefs.current[t.id];
        if (tw) {
            // We can either let GSAP handle the animation smoothly
            // OR force sync it with the state.
            // Since we are updating state frequently, let's sync it.
            // But setting progress directly might be jumpy if updates are slow.
            // For now, let's trust the state as the source of truth.
            tw.progress(t.progress);
        }
    });
  }, [trains]);

  if (!data) return <div className="p-4 text-white">Loading NCB layout...</div>;

  return (
    <div className="relative w-full bg-black rounded-xl overflow-hidden border border-gray-800 shadow-2xl" style={{ minHeight: data.height }}>
      
      {/* Header / Title similar to SSI panel */}
      <div className="absolute top-0 left-0 w-full bg-[#1a1a1a] border-b border-gray-700 p-1 flex justify-between items-center px-4 z-20">
          <span className="text-yellow-400 font-mono font-bold tracking-widest text-sm">{data.station} SSI</span>
          <span className="text-green-500 font-mono text-xs">SYSTEM OK</span>
      </div>

      <div className="relative z-10 p-4 mt-6">
        <svg viewBox={`0 0 ${data.width} ${data.height}`} width="100%" height={data.height} className="font-mono">
          
          {/* Grid lines for realistic effect (optional) */}
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1a1a1a" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Tracks */}
          {data.tracks.map((trk) => (
            <g key={trk.id}>
                {/* Track Outline/Glow */}
                <path
                d={trk.d}
                stroke={trk.color}
                strokeWidth={trk.width}
                fill="none"
                strokeLinecap="round"
                opacity={0.9}
                />
                {/* Track Center Line (if needed for style) */}
                <path
                id={trk.id} // ID for motion path
                d={trk.d}
                stroke="transparent" // Invisible path for motion
                strokeWidth={1}
                fill="none"
                />
                {/* Track Label */}
                {trk.label && (
                    <text fill="#aaa" fontSize="10" dy="-5">
                        <textPath href={`#${trk.id}`} startOffset="50%" textAnchor="middle">
                            {trk.label}
                        </textPath>
                    </text>
                )}
            </g>
          ))}

          {/* Platforms */}
          {data.platforms.map((p) => (
            <g key={p.id}>
              <rect x={p.x} y={p.y} width={p.width} height={p.height} fill="none" stroke="#666" strokeWidth="2" />
              <text x={p.x + p.width / 2} y={p.y + p.height / 2 + 4} fontSize={12} fill="#ccc" textAnchor="middle" className="uppercase tracking-wider font-bold">
                {p.label}
              </text>
            </g>
          ))}

          {/* Switches / Points */}
          {data.switches.map((sw) => (
              <g key={sw.id} transform={`translate(${sw.x}, ${sw.y})`}>
                  <circle r={4} fill="#111" stroke="#fff" strokeWidth={1} />
                  <text x={6} y={4} fontSize={10} fill="#fff" fontWeight="bold">{sw.id}</text>
              </g>
          ))}

          {/* Signals */}
          {data.signals.map((sig) => (
              <g key={sig.id} transform={`translate(${sig.x}, ${sig.y})`}>
                  {/* Signal Pole */}
                  <line x1={0} y1={0} x2={0} y2={-12} stroke="#888" strokeWidth={2} />
                  {/* Signal Head */}
                  <circle cx={0} cy={-12} r={6} fill={sig.color === 'red' ? '#ff3333' : '#33ff33'} stroke="#fff" strokeWidth={1} />
                  <text x={-12} y={-18} fontSize={10} fill="#fff" fontWeight="bold">{sig.label || sig.id}</text>
              </g>
          ))}

          {/* Trains */}
          {trains.map((tr) => (
            <g key={tr.id} id={`train-${tr.displayId || tr.id}`}>
              {/* Train Body */}
              <rect x={-15} y={-6} width={30} height={12} fill={tr.color} stroke="white" strokeWidth={1} rx={2} />
              {/* Train ID */}
              <text x={0} y={20} textAnchor="middle" fill="#fff" fontSize={10} fontWeight="bold" className="drop-shadow-md">
                {tr.displayId}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
