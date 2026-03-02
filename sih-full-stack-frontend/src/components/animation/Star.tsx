import { useEffect, useRef } from "react";
import gsap from "gsap";

interface StarsProps {
  count?: number;
}

export default function Stars({ count = 25 }: StarsProps) {
  const starsRef = useRef<HTMLDivElement[]>([]);
  const positionsRef = useRef<{ top: string; left: string; size: number }[]>([]);

  // Generate random positions once
  if (positionsRef.current.length === 0) {
    positionsRef.current = Array.from({ length: count }).map(() => ({
      top: `${Math.random() * 60}%`, // Keep in upper 60%
      left: `${Math.random() * 100}%`,
      size: Math.random() * 2 + 2, // Size 2-4px for better visibility
    }));
  }

  useEffect(() => {
    starsRef.current.forEach((star, i) => {
      if (star) {
        gsap.to(star, {
          opacity: 0.3 + Math.random() * 0.7, // Pulse between 0.3 and 1.0
          scale: 1.2,
          boxShadow: "0 0 8px 2px rgba(255, 255, 255, 0.8)", // Strong glow
          duration: 1.5 + Math.random() * 2,
          repeat: -1,
          yoyo: true,
          delay: i * 0.1,
          ease: "sine.inOut",
        });
      }
    });
  }, []);

  return (
    <>
      {positionsRef.current.map((pos, i) => (
        <div
          key={i}
          ref={(el) => {
            starsRef.current[i] = el!;
          }}
          className="absolute bg-white rounded-full opacity-40"
          style={{ 
            top: pos.top, 
            left: pos.left,
            width: `${pos.size}px`,
            height: `${pos.size}px`
          }}
        />
      ))}
    </>
  );
}
