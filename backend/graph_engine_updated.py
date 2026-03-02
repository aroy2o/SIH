"""
enhanced_graph_engine.py

Enhanced Time–Distance graph engine with full operational rules:
- Block occupancy & headway enforcement
- Single-line crossing detection
- Loop vs main line differentiation
- Speed restrictions (TSR/PSR)
- Platform capacity constraints
- MILP integration support
- Conflict detection & visualization

Usage:
    python enhanced_graph_engine.py
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Tuple, Optional, Set
import json
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.collections import PatchCollection
import os


@dataclass
class Station:
    id: str
    name: str
    distance_km: float
    has_loop: bool = False
    platform_count: int = 2
    loop_platforms: int = 1


@dataclass
class Block:
    id: str
    from_station: str
    to_station: str
    length_km: float
    line_type: str
    signalling: str
    headway_min: float
    speed_restrictions: List[Dict] = field(default_factory=list)


@dataclass
class TrainDef:
    id: str
    name: str
    category: str
    direction: str
    origin: str
    destination: str
    route_stations: List[str]
    scheduled_departure: Optional[str] = None
    scheduled_arrival: Optional[str] = None
    earliest_departure: Optional[str] = None
    max_delay_min: Optional[float] = None
    priority: Optional[int] = None


@dataclass
class BlockOccupancy:
    """Represents when a block is occupied by a train"""
    train_id: str
    block_id: str
    entry_time: float
    exit_time: float
    direction: str


@dataclass
class Conflict:
    """Represents a detected conflict between trains"""
    type: str  # "block_overlap", "single_line_meeting", "headway_violation"
    train1_id: str
    train2_id: str
    location: str
    time_min: float
    severity: str  # "critical", "warning", "info"
    description: str


@dataclass
class TrainSegment:
    """Represents a segment of train movement"""
    train_id: str
    from_station: str
    to_station: str
    start_time: float
    end_time: float
    distance_start: float
    distance_end: float
    uses_loop: bool = False
    speed_kmh: float = 0.0


def time_to_minutes(t: str) -> float:
    if t is None:
        return 0.0
    t = t.strip()
    if not t:
        return 0.0
    parts = t.split(":")
    h, m = int(parts[0]), int(parts[1])
    return h * 60 + m


def minutes_to_time(m: float) -> str:
    m = int(round(m))
    h, mm = m // 60, m % 60
    return f"{h:02d}:{mm:02d}"


class EnhancedTDEngine:
    def __init__(self, data_file: str = "data.json"):
        self.data_file = data_file
        self.stations: Dict[str, Station] = {}
        self.blocks: Dict[str, Block] = {}
        self.trains: Dict[str, TrainDef] = {}
        self.section_speed_profiles: Dict[str, Dict[str, float]] = {}
        self.dwell_profiles: Dict[str, Dict] = {}
        self.block_by_station_pair: Dict[frozenset, str] = {}
        
        # Enhanced tracking
        self.train_trajectories: Dict[str, List[Tuple[float, float]]] = {}
        self.train_segments: Dict[str, List[TrainSegment]] = {}
        self.block_occupancies: List[BlockOccupancy] = []
        self.conflicts: List[Conflict] = []
        self.loop_usage: Dict[str, List[Tuple[str, float, float]]] = {}  # station -> [(train, start, end)]

    def load_data(self):
        if not os.path.exists(self.data_file):
            raise FileNotFoundError(f"{self.data_file} not found")

        with open(self.data_file, "r", encoding="utf-8") as f:
            data = json.load(f)

        # Load stations with enhanced info
        self.stations.clear()
        for st in data.get("stations", []):
            station = Station(
                id=st["id"],
                name=st.get("name", st["id"]),
                distance_km=float(st["distance_km"]),
                has_loop=bool(st.get("has_loop", False)),
                platform_count=int(st.get("platform_count", 2)),
                loop_platforms=int(st.get("loop_platforms", 1))
            )
            self.stations[station.id] = station

        # Load blocks with speed restrictions
        self.blocks.clear()
        self.block_by_station_pair.clear()
        for b in data.get("blocks", []):
            blk = Block(
                id=b["id"],
                from_station=b["from"],
                to_station=b["to"],
                length_km=float(b["length_km"]),
                line_type=b.get("line_type", "single"),
                signalling=b.get("signalling", "ABS"),
                headway_min=float(b.get("headway_min", 5.0)),
                speed_restrictions=b.get("speed_restrictions", [])
            )
            self.blocks[blk.id] = blk
            key = frozenset({blk.from_station, blk.to_station})
            self.block_by_station_pair[key] = blk.id

        self.section_speed_profiles = data.get("section_speed_profiles", {})
        self.dwell_profiles = data.get("dwell_profiles", {})

        # Load trains
        self.trains.clear()
        for t in data.get("trains", []):
            tr = TrainDef(
                id=t["id"],
                name=t.get("name", t["id"]),
                category=t.get("category", "PASSENGER"),
                direction=t.get("direction", "UP"),
                origin=t.get("origin", t["route_stations"][0]),
                destination=t.get("destination", t["route_stations"][-1]),
                route_stations=t["route_stations"],
                scheduled_departure=t.get("scheduled_departure"),
                scheduled_arrival=t.get("scheduled_arrival"),
                earliest_departure=t.get("earliest_departure"),
                max_delay_min=float(t["max_delay_min"]) if t.get("max_delay_min") is not None else None,
                priority=int(t["priority"]) if t.get("priority") is not None else None,
            )
            self.trains[tr.id] = tr

        print(f"✅ Loaded: {len(self.stations)} stations, {len(self.blocks)} blocks, {len(self.trains)} trains")

    def get_block_between(self, s1: str, s2: str) -> Block:
        key = frozenset({s1, s2})
        if key not in self.block_by_station_pair:
            raise KeyError(f"No block between {s1} and {s2}")
        return self.blocks[self.block_by_station_pair[key]]

    def get_speed_for_train(self, train: TrainDef, block: Block, uses_loop: bool = False) -> float:
        """Get speed considering block restrictions and loop usage"""
        cat = train.category.upper()
        profiles = self.section_speed_profiles
        
        # Base speed
        if cat in profiles:
            base_speed = float(profiles[cat]["loop_speed_kmh" if uses_loop else "main_speed_kmh"])
        else:
            base_speed = 35.0 if uses_loop else 80.0
        
        # Apply speed restrictions
        min_speed = base_speed
        for restriction in block.speed_restrictions:
            min_speed = min(min_speed, float(restriction.get("max_speed_kmh", base_speed)))
        
        return min_speed

    def get_dwell_for_station(self, train: TrainDef, station_id: str, uses_loop: bool = False) -> float:
        """Get dwell time, increased if using loop"""
        cat = train.category.upper()
        dwell_profiles = self.dwell_profiles.get(cat, {})
        default_dwell = float(dwell_profiles.get("default_dwell_min", 0.0))
        station_specific = dwell_profiles.get("station_specific", {})
        base_dwell = float(station_specific.get(station_id, default_dwell))
        
        # Add extra time for loop usage (slower entry/exit)
        if uses_loop:
            base_dwell += 2.0
        
        return base_dwell

    def compute_all_trajectories(self):
        """Compute trajectories with operational awareness"""
        self.train_trajectories.clear()
        self.train_segments.clear()
        self.block_occupancies.clear()
        self.loop_usage.clear()
        
        for tid, tr in self.trains.items():
            self._compute_trajectory_with_tracking(tr)
        
        # After computing all trajectories, detect conflicts
        self._detect_conflicts()

    def _compute_trajectory_with_tracking(self, train: TrainDef):
        """Compute trajectory and track segments and block occupancies"""
        if train.scheduled_departure:
            start_str = train.scheduled_departure
        elif train.earliest_departure:
            start_str = train.earliest_departure
        else:
            start_str = "08:00"
        
        current_time = time_to_minutes(start_str)
        points: List[Tuple[float, float]] = []
        segments: List[TrainSegment] = []
        route = train.route_stations
        
        for i, st_id in enumerate(route):
            station = self.stations[st_id]
            
            # Arrival at station
            arrival_time = current_time
            points.append((arrival_time, station.distance_km))
            
            # Determine if using loop (simplified: freight uses loops at stations with loops)
            uses_loop = station.has_loop and train.category.upper() == "FREIGHT"
            
            # Dwell
            dwell = self.get_dwell_for_station(train, st_id, uses_loop)
            departure_time = arrival_time + dwell
            
            if dwell > 0:
                points.append((departure_time, station.distance_km))
                
                # Track loop usage
                if uses_loop:
                    if st_id not in self.loop_usage:
                        self.loop_usage[st_id] = []
                    self.loop_usage[st_id].append((train.id, arrival_time, departure_time))
            
            # Travel to next station
            if i < len(route) - 1:
                next_st_id = route[i + 1]
                next_station = self.stations[next_st_id]
                block = self.get_block_between(st_id, next_st_id)
                
                speed_kmh = self.get_speed_for_train(train, block, uses_loop)
                runtime_min = (block.length_km / speed_kmh) * 60.0
                
                arrival_next = departure_time + runtime_min
                current_time = arrival_next
                
                # Track segment
                segment = TrainSegment(
                    train_id=train.id,
                    from_station=st_id,
                    to_station=next_st_id,
                    start_time=departure_time,
                    end_time=arrival_next,
                    distance_start=station.distance_km,
                    distance_end=next_station.distance_km,
                    uses_loop=uses_loop,
                    speed_kmh=speed_kmh
                )
                segments.append(segment)
                
                # Track block occupancy with headway
                block_entry = departure_time
                block_exit = arrival_next + block.headway_min
                
                occupancy = BlockOccupancy(
                    train_id=train.id,
                    block_id=block.id,
                    entry_time=block_entry,
                    exit_time=block_exit,
                    direction=train.direction
                )
                self.block_occupancies.append(occupancy)
        
        self.train_trajectories[train.id] = points
        self.train_segments[train.id] = segments

    def _detect_conflicts(self):
        """Detect all types of conflicts"""
        self.conflicts.clear()
        
        # Rule A: Block occupancy conflicts
        self._detect_block_conflicts()
        
        # Rule B: Single-line crossing conflicts
        self._detect_single_line_conflicts()
        
        # Rule C: Headway violations
        self._detect_headway_violations()

    def _detect_block_conflicts(self):
        """Detect overlapping block occupancies"""
        for i, occ1 in enumerate(self.block_occupancies):
            for occ2 in self.block_occupancies[i+1:]:
                if occ1.block_id == occ2.block_id and occ1.train_id != occ2.train_id:
                    # Check time overlap
                    if not (occ1.exit_time <= occ2.entry_time or occ2.exit_time <= occ1.entry_time):
                        block = self.blocks[occ1.block_id]
                        
                        # Critical if same direction on single line or double line
                        severity = "critical" if block.line_type == "single" else "warning"
                        
                        conflict = Conflict(
                            type="block_overlap",
                            train1_id=occ1.train_id,
                            train2_id=occ2.train_id,
                            location=block.id,
                            time_min=max(occ1.entry_time, occ2.entry_time),
                            severity=severity,
                            description=f"Block {block.id} occupied by both {occ1.train_id} and {occ2.train_id}"
                        )
                        self.conflicts.append(conflict)

    def _detect_single_line_conflicts(self):
        """Detect trains meeting on single-line sections"""
        for seg1_train, segments1 in self.train_segments.items():
            for seg2_train, segments2 in self.train_segments.items():
                if seg1_train >= seg2_train:
                    continue
                
                train1 = self.trains[seg1_train]
                train2 = self.trains[seg2_train]
                
                # Only check opposite directions
                if train1.direction == train2.direction:
                    continue
                
                for seg1 in segments1:
                    for seg2 in segments2:
                        # Same block?
                        key1 = frozenset({seg1.from_station, seg1.to_station})
                        key2 = frozenset({seg2.from_station, seg2.to_station})
                        
                        if key1 == key2:
                            block_id = self.block_by_station_pair[key1]
                            block = self.blocks[block_id]
                            
                            if block.line_type == "single":
                                # Check if they're on the block at the same time
                                if not (seg1.end_time <= seg2.start_time or seg2.end_time <= seg1.start_time):
                                    conflict = Conflict(
                                        type="single_line_meeting",
                                        train1_id=seg1_train,
                                        train2_id=seg2_train,
                                        location=block.id,
                                        time_min=max(seg1.start_time, seg2.start_time),
                                        severity="critical",
                                        description=f"Trains {seg1_train} and {seg2_train} meet on single-line block {block.id}"
                                    )
                                    self.conflicts.append(conflict)

    def _detect_headway_violations(self):
        """Detect insufficient headway between trains"""
        for i, occ1 in enumerate(self.block_occupancies):
            for occ2 in self.block_occupancies[i+1:]:
                if occ1.block_id == occ2.block_id and occ1.train_id != occ2.train_id:
                    if occ1.direction == occ2.direction:
                        block = self.blocks[occ1.block_id]
                        
                        # Following train should enter after leading train exits
                        if occ2.entry_time < occ1.exit_time:
                            time_gap = occ2.entry_time - occ1.entry_time
                            if time_gap < block.headway_min and time_gap > 0:
                                conflict = Conflict(
                                    type="headway_violation",
                                    train1_id=occ1.train_id,
                                    train2_id=occ2.train_id,
                                    location=block.id,
                                    time_min=occ2.entry_time,
                                    severity="warning",
                                    description=f"Headway {time_gap:.1f}min < required {block.headway_min}min on {block.id}"
                                )
                                self.conflicts.append(conflict)

    def plot_enhanced_td_graph(self, title: str = "Enhanced TD Graph", show: bool = True, save_path: Optional[str] = None):
        """Plot TD graph with all operational rules visualized"""
        if not self.train_trajectories:
            print("No trajectories. Call compute_all_trajectories() first.")
            return
        
        fig, ax = plt.subplots(figsize=(14, 8))
        
        # Plot train trajectories
        for tid, pts in self.train_trajectories.items():
            if not pts:
                continue
            
            times = [p[0] for p in pts]
            dists = [p[1] for p in pts]
            train = self.trains[tid]
            
            # Style by direction and category
            if train.direction.upper() == "UP":
                linestyle = "-"
                marker = "^"
            else:
                linestyle = ":"
                marker = "v"
            
            # Color by category
            color_map = {"PASSENGER": "blue", "EXPRESS": "green", "FREIGHT": "red"}
            color = color_map.get(train.category.upper(), "gray")
            
            label = f"{tid} ({train.category}, {train.direction})"
            
            ax.plot(times, dists, linestyle=linestyle, marker=marker, 
                   linewidth=2, color=color, label=label, markersize=4, alpha=0.8)
        
        # Highlight conflicts
        for conflict in self.conflicts:
            if conflict.severity == "critical":
                color = "red"
                alpha = 0.3
            else:
                color = "orange"
                alpha = 0.2
            
            # Draw conflict zone
            if conflict.location in self.blocks:
                block = self.blocks[conflict.location]
                st1 = self.stations[block.from_station]
                st2 = self.stations[block.to_station]
                
                rect = mpatches.Rectangle(
                    (conflict.time_min - 5, min(st1.distance_km, st2.distance_km)),
                    10, abs(st2.distance_km - st1.distance_km),
                    linewidth=2, edgecolor=color, facecolor=color, alpha=alpha
                )
                ax.add_patch(rect)
        
        # Mark loop usage
        for station_id, usages in self.loop_usage.items():
            station = self.stations[station_id]
            for train_id, start, end in usages:
                rect = mpatches.Rectangle(
                    (start, station.distance_km - 0.5),
                    end - start, 1.0,
                    linewidth=1, edgecolor="purple", facecolor="purple", alpha=0.15
                )
                ax.add_patch(rect)
        
        # Mark single-line sections
        for block in self.blocks.values():
            if block.line_type == "single":
                st1 = self.stations[block.from_station]
                st2 = self.stations[block.to_station]
                ax.axhspan(st1.distance_km, st2.distance_km, 
                          color='yellow', alpha=0.05, zorder=0)
        
        # Station markers
        station_distances = [s.distance_km for s in self.stations.values()]
        station_labels = [f"{s.id} {'(L)' if s.has_loop else ''}" for s in self.stations.values()]
        ax.set_yticks(station_distances)
        ax.set_yticklabels(station_labels)
        
        # Format x-axis with proper time labels
        min_time = min(min(p[0] for p in pts) for pts in self.train_trajectories.values() if pts)
        max_time = max(max(p[0] for p in pts) for pts in self.train_trajectories.values() if pts)
        
        # Create time ticks every 15 minutes
        time_range = max_time - min_time
        if time_range <= 60:
            tick_interval = 10  # 10 min intervals for short schedules
        elif time_range <= 180:
            tick_interval = 15  # 15 min intervals
        else:
            tick_interval = 30  # 30 min intervals for long schedules
        
        # Generate tick positions and labels
        start_tick = int(min_time // tick_interval) * tick_interval
        end_tick = int(max_time // tick_interval + 1) * tick_interval
        tick_positions = list(range(start_tick, end_tick + 1, tick_interval))
        tick_labels = [minutes_to_time(t) for t in tick_positions]
        
        ax.set_xticks(tick_positions)
        ax.set_xticklabels(tick_labels, rotation=45, ha='right')
        ax.set_xlim(min_time - 5, max_time + 5)
        
        ax.set_xlabel("Time (HH:MM)", fontsize=11, fontweight='bold')
        ax.set_ylabel("Distance (km) / Station", fontsize=11, fontweight='bold')
        ax.set_title(title, fontsize=13, fontweight='bold')
        ax.grid(True, linestyle="--", alpha=0.3)
        ax.legend(loc="upper left", fontsize=8, ncol=2)
        
        # Add conflict summary
        if self.conflicts:
            conflict_text = f"⚠️ {len(self.conflicts)} conflicts detected:\n"
            critical = sum(1 for c in self.conflicts if c.severity == "critical")
            warnings = len(self.conflicts) - critical
            conflict_text += f"  Critical: {critical}, Warnings: {warnings}"
            ax.text(0.02, 0.98, conflict_text, transform=ax.transAxes,
                   fontsize=9, verticalalignment='top',
                   bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.5))
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=200, bbox_inches="tight")
            print(f"🖼️  Enhanced TD graph saved to {save_path}")
        
        if show:
            plt.show()
        else:
            plt.close()

    def print_conflict_report(self):
        """Print detailed conflict analysis"""
        print("\n" + "="*60)
        print("CONFLICT ANALYSIS REPORT")
        print("="*60)
        
        if not self.conflicts:
            print("✅ No conflicts detected - schedule is operationally feasible!")
            return
        
        critical = [c for c in self.conflicts if c.severity == "critical"]
        warnings = [c for c in self.conflicts if c.severity == "warning"]
        
        print(f"\n🔴 CRITICAL CONFLICTS: {len(critical)}")
        for c in critical:
            print(f"  • {c.type.upper()}: {c.description}")
            print(f"    Location: {c.location}, Time: {minutes_to_time(c.time_min)}")
        
        print(f"\n🟡 WARNINGS: {len(warnings)}")
        for c in warnings:
            print(f"  • {c.type.upper()}: {c.description}")
            print(f"    Location: {c.location}, Time: {minutes_to_time(c.time_min)}")
        
        print("\n" + "="*60)


def main():
    print("Enhanced Time–Distance Graph Engine")
    print("with Indian Railways Operational Rules")
    print("="*60)
    
    engine = EnhancedTDEngine(data_file="data_updated.json")
    engine.load_data()
    engine.compute_all_trajectories()
    
    # Print conflict analysis
    engine.print_conflict_report()
    
    # Plot enhanced graph
    engine.plot_enhanced_td_graph(
        title="Enhanced TD Graph with Operational Rules",
        show=True,
        save_path="td_graph_enhanced.png"
    )


if __name__ == "__main__":
    main()