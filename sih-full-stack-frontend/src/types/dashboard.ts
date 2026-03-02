export type Track = { id: string; label?: string; color: string; width: number; d: string };
export type Platform = { id: string; label?: string; x: number; y: number; width: number; height: number };
export type Signal = { id: string; x: number; y: number; color: string; label?: string };
export type Switch = { id: string; x: number; y: number; state: string; label?: string };
export type TrainItem = { id: string; displayId?: string; pathId: string; progress: number; color: string };

export type StationData = {
  station: string;
  width: number;
  height: number;
  bgImage?: string;
  tracks: Track[];
  platforms: Platform[];
  signals: Signal[];
  switches: Switch[];
  trains: TrainItem[];
};
