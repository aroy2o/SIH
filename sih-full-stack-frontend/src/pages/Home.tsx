import { useEffect, useRef, useState } from "react";
import Stars from "../components/animation/Star";
import Signal from "../components/animation/Signal";
import Nav from "../components/animation/Nav";
import TrainLoader from "../components/TrainLoader";
import Train from "../components/animation/Train";

export default function Home() {
  const [loading, setLoading] = useState(true);

  const skyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const signalRedRef = useRef<HTMLDivElement>(null);
  const signalGreenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (loading) return;

    import("gsap").then(({ gsap }) => {
      if (!skyRef.current || !contentRef.current) return;

      // Sky day → night → day gradient animation
      gsap.to(skyRef.current, {
        background: "linear-gradient(to bottom, #87CEEB, #fde047)", // day
        duration: 10,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });

      gsap.to(skyRef.current, {
        background: "linear-gradient(to bottom, #0a0a1a, #1a1a3a)", // night
        duration: 10,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
        delay: 10, // start after day phase
      });

      // Hero text color animation
      gsap.to(contentRef.current, {
        color: "#ffffff",
        duration: 4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    });
  }, [loading]);

  if (loading) return <TrainLoader />;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* Sky */}
      <div ref={skyRef} className="absolute inset-0 transition-all duration-1000" />

      {/* Stars */}
      <Stars count={30} />

      {/* Railway track */}
      <div className="absolute bottom-40 w-full h-[8px] bg-gradient-to-b from-gray-400 to-gray-600 z-0" /> {/* Rail Top */}
      <div className="absolute bottom-[9.8rem] w-full h-[4px] bg-gray-800 z-0" /> {/* Rail Bottom Shadow */}
      
      {/* Sleepers */}
      <div className="absolute bottom-36 w-full flex justify-between px-4 z-0">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="w-12 h-[10px] bg-[#3e2723] rounded-sm shadow-md" // Wood color
            style={{ 
              marginLeft: i % 2 === 0 ? "15px" : "0px",
              transform: "perspective(500px) rotateX(40deg)" 
            }}
          />
        ))}
      </div>

      {/* Ground/Platform Gradient */}
      <div className="absolute bottom-0 w-full h-40 bg-gradient-to-t from-black via-gray-900 to-transparent -z-10" />
      
      {/* Vignette Overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_20%,rgba(0,0,0,0.6)_100%)] z-10" />

      {/* Signal */}
      <Signal
        className="absolute bottom-28 left-20 z-20"
        redRef={signalRedRef}
        greenRef={signalGreenRef}
      />

      {/* Train */}
      <Train signalRedRef={signalRedRef} signalGreenRef={signalGreenRef} />

      {/* Navbar */}
      <Nav />

      {/* Hero Text */}
      <div ref={contentRef} className="absolute top-[18%] left-1/2 -translate-x-1/2 text-center z-30 w-full px-4">
        <h2 className="text-6xl md:text-8xl font-black tracking-tighter drop-shadow-2xl text-white mb-6">
          SMART <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">RAILWAY</span>
        </h2>
        
        <div className="relative inline-block group">
            <div className="absolute -inset-1 bg-blue-500/20 blur-xl rounded-lg group-hover:bg-blue-500/30 transition-all duration-500"></div>
            <p className="relative text-xl md:text-2xl max-w-3xl mx-auto text-blue-50 font-light leading-relaxed drop-shadow-lg bg-black/20 backdrop-blur-sm p-6 rounded-2xl border border-white/10">
            Real-time control, safety alerts, and intelligent analytics.
            <br />
            <span className="font-medium text-blue-200">The future of railway operations is here.</span>
            </p>
        </div>

        <div className="mt-12">
            <button 
              onClick={() => window.location.href = '/dashboard'}
              className="group relative px-10 py-4 bg-white text-black text-lg font-bold rounded-full shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:shadow-[0_0_40px_rgba(255,255,255,0.6)] transition-all duration-300 transform hover:-translate-y-1 overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-3">
          Get Started
          <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
              </span>
            </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-0 w-full py-4 text-center z-40 bg-gradient-to-t from-black/90 to-transparent">
        <p className="text-gray-400 text-xs tracking-[0.2em] uppercase font-medium">
            Built with <span className="text-red-500 animate-pulse">❤️</span> in memories of <span className="text-white">Sanji</span> by Team AXIS
        </p>
      </footer>
    </div>
  );
}
