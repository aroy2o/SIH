import { forwardRef } from "react";

interface SignalProps {
  className?: string;
  redRef: React.RefObject<HTMLDivElement | null>;
  greenRef: React.RefObject<HTMLDivElement | null>;
}

const Signal = forwardRef<HTMLDivElement, SignalProps>(
  ({ className, redRef, greenRef }, ref) => {
    return (
      <div ref={ref} className={`flex flex-col items-center ${className}`}>
        {/* Signal Head */}
        <div className="w-8 h-24 bg-gray-800 rounded-lg border-2 border-gray-600 flex flex-col items-center justify-evenly shadow-2xl z-10">
          {/* Red light */}
          <div
            ref={redRef}
            className="w-5 h-5 bg-red-600 rounded-full opacity-0 shadow-[0_0_15px_4px_rgba(220,38,38,0.9)] border border-red-900"
          />
          {/* Yellow light */}
          <div className="w-5 h-5 bg-yellow-500 rounded-full opacity-30 border border-yellow-900" />
          {/* Green light */}
          <div
            ref={greenRef}
            className="w-5 h-5 bg-green-500 rounded-full opacity-1 shadow-[0_0_15px_4px_rgba(34,197,94,0.9)] border border-green-900"
          />
        </div>

        {/* Pole */}
        <div className="w-3 h-48 bg-gradient-to-r from-gray-700 via-gray-500 to-gray-700 -mt-1"></div>

        {/* Base */}
        <div className="w-10 h-3 bg-gray-600 rounded-t-md shadow-lg"></div>
      </div>
    );
  }
);

export default Signal;
