import { useEffect, useRef } from "react";
import { gsap } from "gsap";

interface TrainProps {
  signalRedRef: React.RefObject<HTMLDivElement | null>;
  signalGreenRef: React.RefObject<HTMLDivElement | null>;
}

export default function Train({ signalRedRef, signalGreenRef }: TrainProps) {
  const trainRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  // 🔊 Sound: Train Horn
  const playHorn = () => {
    try {
      const ctx = getAudioContext();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "square";
      osc1.frequency.setValueAtTime(370, ctx.currentTime); // F#
      osc2.frequency.setValueAtTime(440, ctx.currentTime); // A

      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 1.5);
      osc2.stop(ctx.currentTime + 1.5);
    } catch (e) {}
  };

  // 🔊 Sound: Brakes Squeal
  const playBrakes = () => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(3000, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 2.5);
      
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 2.5);
    } catch (e) {}
  };

  // 🔊 Sound: Engine Chug (Simple Noise Burst)
  const playEngineChug = (duration: number) => {
    try {
      const ctx = getAudioContext();
      const bufferSize = ctx.sampleRate * duration;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 400;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {}
  };

  useEffect(() => {
    if (!trainRef.current) return;

    const timeline = gsap.timeline({ repeat: -1, defaults: { ease: "power1.inOut" } });

    if (signalGreenRef.current) gsap.set(signalGreenRef.current, { opacity: 0 });
    if (signalRedRef.current) gsap.set(signalRedRef.current, { opacity: 1 });

    // Initial position (Right side)
    gsap.set(trainRef.current, { x: "120vw" });

    // Headlight beam animation
    gsap.to("#headlight-beam", {
      opacity: 0.6,
      duration: 0.1,
      repeat: -1,
      yoyo: true,
      ease: "rough"
    });

    // Smoke animation
    gsap.to(".train-smoke", {
      y: -50,
      x: -30,
      opacity: 0,
      scale: 2,
      duration: 1.5,
      stagger: 0.3,
      repeat: -1,
      ease: "power1.out"
    });

    // 1. Train enters from Right and stops at Signal (Left)
    timeline.call(() => playEngineChug(5)); // Start engine sound
    timeline.to(trainRef.current, {
      x: "120px", // Stop position near signal
      duration: 5,
      ease: "power2.out",
      onComplete: playBrakes // Play brakes when stopping
    });
    timeline.to(".train-wheel", {
      rotation: "-=3600",
      duration: 5,
      ease: "power2.out",
      transformOrigin: "center"
    }, "<");

    // 2. Wait at Red Signal
    timeline.to({}, { duration: 2 });

    // 3. Signal turns Green & Horn Sounds
    timeline.call(playHorn);
    timeline.to(signalRedRef.current, { opacity: 0, duration: 0.2 });
    timeline.to(signalGreenRef.current, { opacity: 1, duration: 0.2 }, "<");

    // 4. Train leaves to Left
    timeline.call(() => playEngineChug(4)); // Engine revs up
    timeline.to(trainRef.current, {
      x: "-1500px", // Offscreen Left
      duration: 4,
      ease: "power2.in"
    });
    timeline.to(".train-wheel", {
      rotation: "-=2880",
      duration: 4,
      ease: "power2.in",
      transformOrigin: "center"
    }, "<");

    // 5. Reset Signal to Red for next loop
    timeline.to(signalGreenRef.current, { opacity: 0, duration: 0.2 });
    timeline.to(signalRedRef.current, { opacity: 1, duration: 0.2 }, "<");

    // Train bounce
    gsap.to(trainRef.current, {
      y: 1,
      duration: 0.1,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });
  }, [signalRedRef, signalGreenRef]);

  return (
    <div ref={trainRef} className="absolute bottom-[10.2rem] flex -space-x-1 z-10 items-end drop-shadow-2xl">
      {/* Engine (Facing Left) */}
      <div className="relative">
        {/* Smoke Particles */}
        <div className="absolute top-4 left-16">
           <div className="train-smoke absolute w-3 h-3 bg-gray-400 rounded-full opacity-80" />
           <div className="train-smoke absolute w-4 h-4 bg-gray-300 rounded-full opacity-80 delay-100" />
           <div className="train-smoke absolute w-3 h-3 bg-gray-500 rounded-full opacity-80 delay-200" />
        </div>

        <svg width="260" height="130" viewBox="0 0 260 130" className="z-20">
          <defs>
            <linearGradient id="engineBody" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e40af" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
            <linearGradient id="windowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#111" />
              <stop offset="100%" stopColor="#333" />
            </linearGradient>
          </defs>
          
          {/* Main Body */}
          <path d="M 40 100 L 260 100 L 260 20 L 80 20 Q 40 20 20 60 L 10 100 Z" fill="url(#engineBody)" />
          <path d="M 10 100 L 40 100 L 40 120 L 20 110 Z" fill="#111" /> {/* Cowcatcher */}
          
          {/* Chimney */}
          <rect x="60" y="10" width="15" height="15" fill="#111" />

          {/* Cab Window */}
          <path d="M 45 30 L 90 30 L 90 55 L 35 55 Q 35 40 45 30 Z" fill="url(#windowGrad)" stroke="#475569" strokeWidth="2" />

          {/* Stripe */}
          <rect x="20" y="75" width="240" height="10" fill="#fbbf24" />

          {/* Headlight */}
          <defs>
            <linearGradient id="headlightBeam" x1="0%" y1="0%" x2="100%" y2="0%">
               <stop offset="0%" stopColor="#fef08a" stopOpacity="0.6" />
               <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="25" cy="80" r="6" fill="#fef08a" className="animate-pulse" />
          <path id="headlight-beam" d="M 20 80 L -150 20 L -150 140 Z" fill="url(#headlightBeam)" />
          
          {/* Wheels */}
          <g className="train-wheel" transform-origin="60 115">
             <circle cx="60" cy="115" r="14" fill="#1f2937" stroke="#9ca3af" strokeWidth="3" strokeDasharray="6" />
             <circle cx="60" cy="115" r="6" fill="#000" />
          </g>
          <g className="train-wheel" transform-origin="130 115">
             <circle cx="130" cy="115" r="14" fill="#1f2937" stroke="#9ca3af" strokeWidth="3" strokeDasharray="6" />
             <circle cx="130" cy="115" r="6" fill="#000" />
          </g>
          <g className="train-wheel" transform-origin="200 115">
             <circle cx="200" cy="115" r="14" fill="#1f2937" stroke="#9ca3af" strokeWidth="3" strokeDasharray="6" />
             <circle cx="200" cy="115" r="6" fill="#000" />
          </g>
        </svg>
      </div>

      {/* Coaches */}
      {[...Array(6)].map((_, i) => (
        <svg key={i} width="190" height="130" viewBox="0 0 190 130" className="z-10">
          <defs>
            <linearGradient id={`coachBody-${i}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>

          {/* Connector */}
          <rect x="0" y="80" width="10" height="10" fill="#333" />

          {/* Body */}
          <rect x="5" y="25" width="185" height="80" rx="4" fill={`url(#coachBody-${i})`} />
          
          {/* Roof */}
          <path d="M 5 25 L 190 25 L 180 15 L 15 15 Z" fill="#1e3a8a" />

          {/* Windows */}
          {[...Array(4)].map((_, w) => (
            <rect key={w} x={20 + w * 42} y="35" width="30" height="20" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          ))}

          {/* Stripe */}
          <rect x="5" y="75" width="185" height="8" fill="#fbbf24" />

          {/* Wheels */}
          <g className="train-wheel" transform-origin="45 115">
             <circle cx="45" cy="115" r="12" fill="#1f2937" stroke="#9ca3af" strokeWidth="3" strokeDasharray="5" />
             <circle cx="45" cy="115" r="5" fill="#000" />
          </g>
          <g className="train-wheel" transform-origin="145 115">
             <circle cx="145" cy="115" r="12" fill="#1f2937" stroke="#9ca3af" strokeWidth="3" strokeDasharray="5" />
             <circle cx="145" cy="115" r="5" fill="#000" />
          </g>
        </svg>
      ))}
    </div>
  );
}
