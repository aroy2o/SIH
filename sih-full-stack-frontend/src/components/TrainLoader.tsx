import { useEffect, useRef } from "react";
import { gsap } from "gsap";

export default function TrainLoader() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Wheel rotation
      gsap.to(".loader-wheel", {
        rotation: 360,
        duration: 0.8,
        repeat: -1,
        ease: "linear",
        transformOrigin: "center",
      });

      // Train bounce
      gsap.to(".loader-train", {
        y: -2,
        duration: 0.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Smoke animation
      gsap.to(".loader-smoke", {
        y: -30,
        x: -15,
        scale: 1.5,
        opacity: 0,
        duration: 1,
        stagger: 0.3,
        repeat: -1,
        ease: "power1.out",
      });

      // Track moving effect
      gsap.to(".loader-track-line", {
        x: "-50%",
        duration: 0.4,
        repeat: -1,
        ease: "linear",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white">
      <div className="relative mb-8">
        {/* Smoke Particles */}
        <div className="absolute -top-6 left-4 flex">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="loader-smoke absolute w-3 h-3 bg-blue-400/50 rounded-full blur-[2px]"
            />
          ))}
        </div>

        {/* Train SVG */}
        <svg width="140" height="70" viewBox="0 0 140 70" className="loader-train drop-shadow-[0_0_15px_rgba(59,130,246,0.6)]">
          <defs>
            <linearGradient id="loaderBody" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e40af" />
              <stop offset="100%" stopColor="#60a5fa" />
            </linearGradient>
          </defs>
          
          {/* Main Body */}
          <path d="M 10 55 L 130 55 L 130 15 L 50 15 Q 10 15 10 55 Z" fill="url(#loaderBody)" />
          <path d="M 10 55 L 40 55 L 30 65 L 10 60 Z" fill="#1e3a8a" /> {/* Cowcatcher */}
          
          {/* Window */}
          <path d="M 55 20 L 120 20 L 120 40 L 55 40 Z" fill="#0f172a" stroke="#3b82f6" strokeWidth="1" />
          
          {/* Stripe */}
          <rect x="10" y="48" width="120" height="4" fill="#fbbf24" />

          {/* Wheels */}
          {[35, 70, 105].map((cx, i) => (
            <g key={i} className="loader-wheel" transform-origin={`${cx} 60`}>
              <circle cx={cx} cy="60" r="9" fill="#1f2937" stroke="#9ca3af" strokeWidth="2" strokeDasharray="5" />
              <circle cx={cx} cy="60" r="3" fill="#fbbf24" />
            </g>
          ))}
        </svg>
      </div>

      {/* Infinite Track */}
      <div className="w-64 h-1 bg-gray-800 relative overflow-hidden rounded-full">
        <div className="loader-track-line absolute top-0 left-0 w-[200%] h-full bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-70" />
      </div>

      {/* Loading Text */}
      <div className="mt-6 flex flex-col items-center gap-2">
        <h3 className="text-2xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
          LOADING
        </h3>
        <div className="flex gap-1">
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></span>
        </div>
        <p className="text-xs text-gray-500 font-mono mt-2">INITIALIZING RAILWAY SYSTEMS...</p>
      </div>
    </div>
  );
}
