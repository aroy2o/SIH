"""
Graph Engine Service
====================
Refactored graph engine as a service with improved architecture.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Tuple, Optional, Set, Any
import io
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.collections import PatchCollection

from app.core.logging import logger
from app.models.schemas import (
    RailwayNetworkRequest,
    GraphDataResponse,
    StationSchema,
    TrainTrajectory,
    TrajectoryPoint,
    ConflictSchema,
    KPISchema,
    GraphOptionsSchema,
    ImageFormat
)

# --- Dataclasses from Enhanced Graph Engine ---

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
    train_id: str
    block_id: str
    entry_time: float
    exit_time: float
    direction: str

@dataclass
class Conflict:
    type: str
    train1_id: str
    train2_id: str
    location: str
    time_min: float
    severity: str
    description: str

@dataclass
class TrainSegment:
    train_id: str
    from_station: str
    to_station: str
    start_time: float
    end_time: float
    distance_start: float
    distance_end: float
    uses_loop: bool = False
    speed_kmh: float = 0.0

def time_to_minutes(t: Optional[str]) -> float:
    if t is None:
        return 0.0
    t = t.strip()
    if not t:
        return 0.0
    try:
        parts = t.split(":")
        h, m = int(parts[0]), int(parts[1])
        return h * 60 + m
    except ValueError:
        return 0.0

def minutes_to_time(m: float) -> str:
    m = int(round(m))
    h, mm = m // 60, m % 60
    return f"{h:02d}:{mm:02d}"

class EnhancedTDEngine:
    def __init__(self):
        self.stations: Dict[str, Station] = {}
        self.blocks: Dict[str, Block] = {}
        self.trains: Dict[str, TrainDef] = {}
        self.section_speed_profiles: Dict[str, Dict[str, float]] = {}
        self.dwell_profiles: Dict[str, Dict] = {}
        self.block_by_station_pair: Dict[frozenset, str] = {}
        
        self.train_trajectories: Dict[str, List[Tuple[float, float]]] = {}
        self.train_segments: Dict[str, List[TrainSegment]] = {}
        self.block_occupancies: List[BlockOccupancy] = []
        self.conflicts: List[Conflict] = []
        self.loop_usage: Dict[str, List[Tuple[str, float, float]]] = {}

    def load_from_request(self, data: RailwayNetworkRequest):
        # Load stations
        self.stations.clear()
        for st in data.stations:
            station = Station(
                id=st.id,
                name=st.name,
                distance_km=st.distance_km,
                has_loop=st.has_loop,
                platform_count=st.platform_count,
                loop_platforms=st.loop_platforms
            )
            self.stations[station.id] = station

        # Load blocks
        self.blocks.clear()
        self.block_by_station_pair.clear()
        for b in data.blocks:
            blk = Block(
                id=b.id,
                from_station=b.from_station,
                to_station=b.to_station,
                length_km=b.length_km,
                line_type=b.line_type,
                signalling=b.signalling,
                headway_min=b.headway_min,
                speed_restrictions=b.speed_restrictions
            )
            self.blocks[blk.id] = blk
            key = frozenset({blk.from_station, blk.to_station})
            self.block_by_station_pair[key] = blk.id

        # Load profiles
        if data.section_speed_profiles:
            self.section_speed_profiles = data.section_speed_profiles.model_dump(exclude_none=True)
        if data.dwell_profiles:
            self.dwell_profiles = data.dwell_profiles.model_dump(exclude_none=True)

        # Load trains
        self.trains.clear()
        for t in data.trains:
            tr = TrainDef(
                id=t.id,
                name=t.name,
                category=t.category,
                direction=t.direction,
                origin=t.origin,
                destination=t.destination,
                route_stations=t.route_stations,
                scheduled_departure=t.scheduled_departure,
                scheduled_arrival=t.scheduled_arrival,
                earliest_departure=t.earliest_departure,
                max_delay_min=t.max_delay_min,
                priority=t.priority
            )
            self.trains[tr.id] = tr

    def get_block_between(self, s1: str, s2: str) -> Block:
        key = frozenset({s1, s2})
        if key not in self.block_by_station_pair:
            raise KeyError(f"No block between {s1} and {s2}")
        return self.blocks[self.block_by_station_pair[key]]

    def get_speed_for_train(self, train: TrainDef, block: Block, uses_loop: bool = False) -> float:
        cat = train.category.upper()
        profiles = self.section_speed_profiles
        
        if cat in profiles:
            # Handle nested dict structure from Pydantic dump
            cat_profile = profiles[cat]
            if isinstance(cat_profile, dict):
                base_speed = float(cat_profile.get("loop_speed_kmh" if uses_loop else "main_speed_kmh", 80.0))
            else:
                base_speed = 80.0
        else:
            base_speed = 35.0 if uses_loop else 80.0
        
        min_speed = base_speed
        for restriction in block.speed_restrictions:
            min_speed = min(min_speed, float(restriction.get("max_speed_kmh", base_speed)))
        
        return min_speed

    def get_dwell_for_station(self, train: TrainDef, station_id: str, uses_loop: bool = False) -> float:
        cat = train.category.upper()
        dwell_profiles = self.dwell_profiles.get(cat, {})
        default_dwell = float(dwell_profiles.get("default_dwell_min", 0.0))
        station_specific = dwell_profiles.get("station_specific", {})
        base_dwell = float(station_specific.get(station_id, default_dwell))
        
        if uses_loop:
            base_dwell += 2.0
        
        return base_dwell

    def compute_all_trajectories(self):
        self.train_trajectories.clear()
        self.train_segments.clear()
        self.block_occupancies.clear()
        self.loop_usage.clear()
        
        for tid, tr in self.trains.items():
            self._compute_trajectory_with_tracking(tr)
        
        self._detect_conflicts()

    def _compute_trajectory_with_tracking(self, train: TrainDef):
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
            if st_id not in self.stations:
                continue
            station = self.stations[st_id]
            
            arrival_time = current_time
            points.append((arrival_time, station.distance_km))
            
            uses_loop = station.has_loop and train.category.upper() == "FREIGHT"
            
            dwell = self.get_dwell_for_station(train, st_id, uses_loop)
            departure_time = arrival_time + dwell
            
            if dwell > 0:
                points.append((departure_time, station.distance_km))
                if uses_loop:
                    if st_id not in self.loop_usage:
                        self.loop_usage[st_id] = []
                    self.loop_usage[st_id].append((train.id, arrival_time, departure_time))
            
            if i < len(route) - 1:
                next_st_id = route[i + 1]
                if next_st_id not in self.stations:
                    continue
                next_station = self.stations[next_st_id]
                try:
                    block = self.get_block_between(st_id, next_st_id)
                except KeyError:
                    continue
                
                speed_kmh = self.get_speed_for_train(train, block, uses_loop)
                if speed_kmh <= 0: speed_kmh = 1.0 # Avoid division by zero
                runtime_min = (block.length_km / speed_kmh) * 60.0
                
                arrival_next = departure_time + runtime_min
                current_time = arrival_next
                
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
        self.conflicts.clear()
        self._detect_block_conflicts()
        self._detect_single_line_conflicts()
        self._detect_headway_violations()

    def _detect_block_conflicts(self):
        for i, occ1 in enumerate(self.block_occupancies):
            for occ2 in self.block_occupancies[i+1:]:
                if occ1.block_id == occ2.block_id and occ1.train_id != occ2.train_id:
                    if not (occ1.exit_time <= occ2.entry_time or occ2.exit_time <= occ1.entry_time):
                        block = self.blocks[occ1.block_id]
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
        for seg1_train, segments1 in self.train_segments.items():
            for seg2_train, segments2 in self.train_segments.items():
                if seg1_train >= seg2_train:
                    continue
                
                train1 = self.trains[seg1_train]
                train2 = self.trains[seg2_train]
                
                if train1.direction == train2.direction:
                    continue
                
                for seg1 in segments1:
                    for seg2 in segments2:
                        key1 = frozenset({seg1.from_station, seg1.to_station})
                        key2 = frozenset({seg2.from_station, seg2.to_station})
                        
                        if key1 == key2:
                            try:
                                block_id = self.block_by_station_pair[key1]
                                block = self.blocks[block_id]
                                
                                if block.line_type == "single":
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
                            except KeyError:
                                pass

    def _detect_headway_violations(self):
        for i, occ1 in enumerate(self.block_occupancies):
            for occ2 in self.block_occupancies[i+1:]:
                if occ1.block_id == occ2.block_id and occ1.train_id != occ2.train_id:
                    if occ1.direction == occ2.direction:
                        block = self.blocks[occ1.block_id]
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

    def generate_plot(self, options: GraphOptionsSchema) -> Tuple[bytes, str]:
        """
        Generates a matplotlib plot of the time-distance graph.
        Returns (image_bytes, mime_type).
        """
        plt.figure(figsize=(options.width / 100, options.height / 100), dpi=100)
        ax = plt.gca()

        # 1. Plot Stations (Horizontal Lines)
        for station in self.stations.values():
            y = station.distance_km
            plt.axhline(y=y, color='lightgray', linestyle='--', linewidth=0.5)
            plt.text(-5, y, station.name, va='center', ha='right', fontsize=8)

        # 2. Plot Trajectories
        for tid, pts in self.train_trajectories.items():
            if not pts:
                continue
            
            train = self.trains[tid]
            times = [p[0] for p in pts]
            dists = [p[1] for p in pts]
            
            # Determine color
            color_map = {"PASSENGER": "blue", "EXPRESS": "green", "FREIGHT": "red"}
            color = color_map.get(train.category.upper(), "gray")
            
            plt.plot(times, dists, color=color, label=train.name, linewidth=1.5)
            
            # Add labels at start/end
            if options.show_train_labels:
                plt.text(times[0], dists[0], train.name, fontsize=8, color=color, ha='right')
                plt.text(times[-1], dists[-1], train.name, fontsize=8, color=color, ha='left')

        # 3. Plot Conflicts
        if options.show_conflicts:
            for conflict in self.conflicts:
                if conflict.severity == "critical":
                    plt.plot(conflict.time_min, self.blocks[conflict.location].length_km, 'rx', markersize=10, markeredgewidth=2)
                elif conflict.severity == "warning":
                    plt.plot(conflict.time_min, self.blocks[conflict.location].length_km, 'yx', markersize=8, markeredgewidth=2)

        # Formatting
        plt.xlabel("Time (minutes)")
        plt.ylabel("Distance (km)")
        plt.title(options.title or "Time-Distance Graph")
        plt.grid(True, which='both', linestyle=':', alpha=0.6)
        
        # Legend
        if options.show_legend:
            handles, labels = plt.gca().get_legend_handles_labels()
            by_label = dict(zip(labels, handles))
            plt.legend(by_label.values(), by_label.keys(), loc='upper right', fontsize='small')

        # Save to buffer
        buf = io.BytesIO()
        format_str = options.format.value if hasattr(options.format, 'value') else options.format
        plt.savefig(buf, format=format_str, bbox_inches='tight')
        plt.close()
        buf.seek(0)
        
        mime_type = f"image/{format_str}"
        return buf.getvalue(), mime_type

def create_engine_from_request(request: RailwayNetworkRequest) -> EnhancedTDEngine:
    """Helper to create and populate engine from request"""
    engine = EnhancedTDEngine()
    engine.load_from_request(request)
    engine.compute_all_trajectories()
    return engine

async def generate_graph_image_service(request: RailwayNetworkRequest, options: GraphOptionsSchema) -> Tuple[bytes, str]:
    """
    Service function to generate graph image from request.
    """
    engine = create_engine_from_request(request)
    return engine.generate_plot(options)

async def create_graph_service(request: RailwayNetworkRequest) -> GraphDataResponse:
    """
    Service function to generate graph data from request.
    """
    engine = create_engine_from_request(request)

    
    # Convert to response schema
    
    # 1. Stations
    stations_resp = [
        StationSchema(
            id=s.id,
            name=s.name,
            distance_km=s.distance_km,
            has_loop=s.has_loop,
            platform_count=s.platform_count,
            loop_platforms=s.loop_platforms
        ) for s in engine.stations.values()
    ]
    
    # 2. Trajectories
    trajectories_resp = []
    for tid, pts in engine.train_trajectories.items():
        if not pts:
            continue
        
        train = engine.trains[tid]
        points = [TrajectoryPoint(time=p[0], distance=p[1]) for p in pts]
        
        # Determine color
        color_map = {"PASSENGER": "blue", "EXPRESS": "green", "FREIGHT": "red"}
        color = color_map.get(train.category.upper(), "gray")
        
        trajectories_resp.append(TrainTrajectory(
            train_id=tid,
            train_name=train.name,
            train_type=train.category,
            points=points,
            color=color
        ))
    
    # 3. Conflicts
    conflicts_resp = [
        ConflictSchema(
            type=c.type,
            train1_id=c.train1_id,
            train2_id=c.train2_id,
            location=c.location,
            time_min=c.time_min,
            severity=c.severity,
            description=c.description
        ) for c in engine.conflicts
    ]
    
    # 4. KPIs
    critical_conflicts = sum(1 for c in engine.conflicts if c.severity == "critical")
    warning_conflicts = len(engine.conflicts) - critical_conflicts
    
    kpis = KPISchema(
        total_stations=len(engine.stations),
        total_blocks=len(engine.blocks),
        total_trains=len(engine.trains),
        total_conflicts=len(engine.conflicts),
        critical_conflicts=critical_conflicts,
        warning_conflicts=warning_conflicts
    )
    
    return GraphDataResponse(
        stations=stations_resp,
        trajectories=trajectories_resp,
        conflicts=conflicts_resp,
        kpis=kpis
    )
