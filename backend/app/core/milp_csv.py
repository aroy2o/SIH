"""
milp_corridor.py

MILP model for maximizing freight throughput on a single corridor,
using infrastructure data from `corridor_clean.csv`.

Assumptions:
- `corridor_clean.csv` has one row per directed block with columns:
  block_id,from_station,from_station_name,from_km,from_num_platforms,from_num_loops,
  to_station,to_station_name,to_km,to_num_platforms,to_num_loops,
  block_km,signalling,direction,is_single_line,main_line_count,loop_line_count,
  psr_passenger,psr_freight,gradient,curvature,freight_run_time_min
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Tuple

import math
import pandas as pd
import pulp


# =============================================================================
# Data classes
# =============================================================================

@dataclass
class Station:
    code: str
    name: str
    km: float
    num_platforms: int
    num_loops: int


@dataclass
class BlockSection:
    block_id: str
    from_station: str
    to_station: str
    length_km: float
    signalling: str
    direction: str            # "UP" or "DN"
    is_single_line: bool
    main_line_count: int
    loop_line_count: int
    psr_passenger: float | None
    psr_freight: float | None
    gradient: float | None
    curvature: float | None
    freight_run_time_min: float | None


@dataclass
class TrainRoute:
    train_id: str
    train_type: str           # "PASSENGER" or "FREIGHT"
    direction: str            # "UP" or "DN"
    blocks: List[str]         # ordered list of block_ids


@dataclass
class CorridorData:
    stations: Dict[str, Station]
    blocks: Dict[str, BlockSection]


# =============================================================================
# Load corridor_clean.csv
# =============================================================================

def load_corridor_data(csv_path: str = "corridor_clean.csv") -> CorridorData:
    df = pd.read_csv(csv_path)

    # Basic cleaning / type conversions
    bool_cols = ["is_single_line"]
    for col in bool_cols:
        if col in df.columns:
            df[col] = df[col].astype(bool)

    # Create stations from from_* and to_* columns
    stations: Dict[str, Station] = {}

    def _add_station(code, name, km, nplat, nloop):
        if pd.isna(code) or not isinstance(code, str):
            return
        code = code.strip()
        if code not in stations:
            stations[code] = Station(
                code=code,
                name=str(name) if isinstance(name, str) else code,
                km=float(km) if not pd.isna(km) else 0.0,
                num_platforms=int(nplat) if not pd.isna(nplat) else 0,
                num_loops=int(nloop) if not pd.isna(nloop) else 0,
            )
        else:
            # Optionally reconcile km/platforms/loops if needed
            pass

    for _, row in df.iterrows():
        _add_station(
            row["from_station"],
            row["from_station_name"],
            row["from_km"],
            row["from_num_platforms"],
            row["from_num_loops"],
        )
        _add_station(
            row["to_station"],
            row["to_station_name"],
            row["to_km"],
            row["to_num_platforms"],
            row["to_num_loops"],
        )

    # Create blocks
    blocks: Dict[str, BlockSection] = {}
    for _, row in df.iterrows():
        block_id = str(row["block_id"])
        blocks[block_id] = BlockSection(
            block_id=block_id,
            from_station=str(row["from_station"]) if not pd.isna(row["from_station"]) else "",
            to_station=str(row["to_station"]) if not pd.isna(row["to_station"]) else "",
            length_km=float(row["block_km"]) if not pd.isna(row["block_km"]) else 0.0,
            signalling=str(row["signalling"]) if not pd.isna(row["signalling"]) else "",
            direction=str(row["direction"]).upper() if not pd.isna(row["direction"]) else "",
            is_single_line=bool(row["is_single_line"]),
            main_line_count=int(row["main_line_count"]) if not pd.isna(row["main_line_count"]) else 0,
            loop_line_count=int(row["loop_line_count"]) if not pd.isna(row["loop_line_count"]) else 0,
            psr_passenger=float(row["psr_passenger"]) if "psr_passenger" in df.columns and not pd.isna(row["psr_passenger"]) else None,
            psr_freight=float(row["psr_freight"]) if "psr_freight" in df.columns and not pd.isna(row["psr_freight"]) else None,
            gradient=float(row["gradient"]) if "gradient" in df.columns and not pd.isna(row["gradient"]) else None,
            curvature=float(row["curvature"]) if "curvature" in df.columns and not pd.isna(row["curvature"]) else None,
            freight_run_time_min=float(row["freight_run_time_min"]) if "freight_run_time_min" in df.columns and not pd.isna(row["freight_run_time_min"]) else None,
        )

    return CorridorData(stations=stations, blocks=blocks)


#

# =============================================================================
# MILP model
# =============================================================================

def estimate_block_run_times(corridor: CorridorData,
                             v_passenger_default: float = 80.0,
                             v_freight_default: float = 60.0) -> Tuple[Dict[str, float], Dict[str, float]]:
    """
    Compute min running times per block for passenger and freight.
    Uses psr_passenger/psr_freight if available, otherwise defaults.
    """
    tau_pass: Dict[str, float] = {}
    tau_fre: Dict[str, float] = {}

    for b in corridor.blocks.values():
        L = max(b.length_km, 0.01)  # avoid zero
        # passenger
        if b.psr_passenger and b.psr_passenger > 0:
            v_p = b.psr_passenger
        else:
            v_p = v_passenger_default
        tau_pass[b.block_id] = 60.0 * L / v_p

        # freight
        if b.freight_run_time_min and b.freight_run_time_min > 0:
            tau_fre[b.block_id] = b.freight_run_time_min
        else:
            if b.psr_freight and b.psr_freight > 0:
                v_f = b.psr_freight
            else:
                v_f = v_freight_default
            tau_fre[b.block_id] = 60.0 * L / v_f

    return tau_pass, tau_fre


def signalling_headway(signalling: str) -> float:
    """
    Rough mapping from signalling type to same-direction headway (minutes).
    You can refine this based on real IR rules.
    """
    signalling = (signalling or "").upper()
    if "AUTO" in signalling:
        return 3.0
    if "MACL" in signalling:
        return 4.0
    if "AB" in signalling:
        return 5.0
    return 6.0  # default fallback


def build_and_solve_milp(corridor: CorridorData,
                         p_trains: List[TrainRoute],
                         f_trains: List[TrainRoute],
                         horizon: float = 24 * 60.0):
    # Precompute run times
    tau_pass, tau_fre = estimate_block_run_times(corridor)

    # Build train index sets
    trains = p_trains + f_trains
    train_ids = [t.train_id for t in trains]
    passenger_ids = [t.train_id for t in p_trains]
    freight_ids = [t.train_id for t in f_trains]

    # Quick helpers
    route_of = {t.train_id: t for t in trains}
    direction_of = {t.train_id: t.direction for t in trains}
    type_of = {t.train_id: t.train_type for t in trains}

    # Generate a list of (train, block) pairs used
    TB: List[Tuple[str, str]] = []
    for t in trains:
        for b in t.blocks:
            TB.append((t.train_id, b))

    # Earliest departure times: just synthetic (spread in time)
    R: Dict[str, float] = {}
    base_start = 0.0
    for i, pid in enumerate(passenger_ids):
        R[pid] = base_start + i * 30.0  # every 30 min
    for i, fid in enumerate(freight_ids):
        R[fid] = base_start + 15.0 + i * 20.0  # freight start times

    # Headway / clearance per block
    H_b: Dict[str, float] = {}
    C_b: Dict[str, float] = {}
    for b in corridor.blocks.values():
        H_b[b.block_id] = signalling_headway(b.signalling)
        # Opposite-direction clearance: a bit larger
        C_b[b.block_id] = H_b[b.block_id] + 3.0

    # Big-M
    M = horizon + 60.0

    # -------------------------------------------------------------------------
    # Build MILP model
    # -------------------------------------------------------------------------
    model = pulp.LpProblem("CorridorFreightThroughput", pulp.LpMaximize)

    # Variables: entry/exit times
    e = pulp.LpVariable.dicts("e", (train_ids, [b for b in corridor.blocks.keys()]), lowBound=0, upBound=horizon, cat="Continuous")
    x = pulp.LpVariable.dicts("x", (train_ids, [b for b in corridor.blocks.keys()]), lowBound=0, upBound=horizon, cat="Continuous")

    # Freight acceptance
    y = pulp.LpVariable.dicts("y", freight_ids, lowBound=0, upBound=1, cat="Binary")

    # Precedence binaries
    Z_same = {}
    Z_opp = {}

    # -------------------------------------------------------------------------
    # Constraints: Running time & route continuity
    # -------------------------------------------------------------------------

    # Running time
    for t in trains:
        for i, b_id in enumerate(t.blocks):
            if type_of[t.train_id] == "PASSENGER":
                tau = tau_pass[b_id]
            else:
                tau = tau_fre[b_id]
            model += x[t.train_id][b_id] >= e[t.train_id][b_id] + tau, f"RunTime_{t.train_id}_{i}_{b_id}"

    # Route continuity & unused blocks = 0
    for t in trains:
        blocks = t.blocks
        for i, b_id in enumerate(blocks):
            # unused blocks for trains not using them
            pass  # we only added constraints for used ones

            # continuity to next block
            if i < len(blocks) - 1:
                b_next = blocks[i + 1]
                model += e[t.train_id][b_next] >= x[t.train_id][b_id], f"Continuity_{t.train_id}_{i}_{b_id}_to_{b_next}"

    # Origin departure times
    for pid in passenger_ids:
        route = route_of[pid]
        first_block = route.blocks[0]
        model += e[pid][first_block] == R[pid], f"PassengerOrigin_{pid}"

    for fid in freight_ids:
        route = route_of[fid]
        first_block = route.blocks[0]
        model += e[fid][first_block] >= R[fid] - M * (1 - y[fid]), f"FreightOrigin_{fid}"

    # -------------------------------------------------------------------------
    # Headway & conflict constraints
    # -------------------------------------------------------------------------

    # Build quick structures:
    # For each block, list trains using it
    trains_on_block: Dict[str, List[str]] = {b_id: [] for b_id in corridor.blocks.keys()}
    for t in trains:
        for b_id in t.blocks:
            trains_on_block[b_id].append(t.train_id)

    # Same-direction headway
    for b_id, t_list in trains_on_block.items():
        block = corridor.blocks[b_id]
        for i in range(len(t_list)):
            for j in range(i + 1, len(t_list)):
                t1 = t_list[i]
                t2 = t_list[j]
                if direction_of[t1] != direction_of[t2]:
                    continue
                # define Z_same
                z_name = (t1, t2, b_id)
                Z_same[z_name] = pulp.LpVariable(f"Z_same_{t1}_{t2}_{b_id}", lowBound=0, upBound=1, cat="Binary")
                z = Z_same[z_name]

                H = H_b[b_id]
                # headway constraints
                model += e[t2][b_id] >= x[t1][b_id] + H - M * (1 - z), f"SameDir1_{t1}_{t2}_{b_id}"
                model += e[t1][b_id] >= x[t2][b_id] + H - M * (z), f"SameDir2_{t1}_{t2}_{b_id}"

    # Opposite-direction conflicts on single-line blocks
    for b_id, t_list in trains_on_block.items():
        block = corridor.blocks[b_id]
        if not block.is_single_line:
            continue
        for i in range(len(t_list)):
            for j in range(i + 1, len(t_list)):
                t1 = t_list[i]
                t2 = t_list[j]
                if direction_of[t1] == direction_of[t2]:
                    continue
                z_name = (t1, t2, b_id)
                Z_opp[z_name] = pulp.LpVariable(f"Z_opp_{t1}_{t2}_{b_id}", lowBound=0, upBound=1, cat="Binary")
                z = Z_opp[z_name]
                C = C_b[b_id]
                model += e[t2][b_id] >= x[t1][b_id] + C - M * (1 - z), f"OppDir1_{t1}_{t2}_{b_id}"
                model += e[t1][b_id] >= x[t2][b_id] + C - M * (z), f"OppDir2_{t1}_{t2}_{b_id}"

    # -------------------------------------------------------------------------
    # Objective: maximize number of accepted freight trains
    # -------------------------------------------------------------------------
    model += pulp.lpSum([y[fid] for fid in freight_ids]), "MaxFreightAccepted"

    # -------------------------------------------------------------------------
    # Solve
    # -------------------------------------------------------------------------
    print("Solving MILP with CBC...")
    solver = pulp.PULP_CBC_CMD(msg=True, timeLimit=300)
    result_status = model.solve(solver)
    print("Status:", pulp.LpStatus[result_status])
    print("Objective value:", pulp.value(model.objective))

    # -------------------------------------------------------------------------
    # Extract solution
    # -------------------------------------------------------------------------
    accepted_freight = [fid for fid in freight_ids if y[fid].value() > 0.5]
    print("\nAccepted freight trains:")
    for fid in accepted_freight:
        print("  ", fid)

    # Optionally print schedule for one train
    for fid in accepted_freight[:2]:
        print(f"\nSchedule for {fid}:")
        route = route_of[fid]
        for b_id in route.blocks:
            et = e[fid][b_id].value()
            xt = x[fid][b_id].value()
            if et is None or xt is None:
                continue
            block = corridor.blocks[b_id]
            print(f"  Block {b_id:10s} {block.from_station:4s}->{block.to_station:4s} "
                  f"e={et:7.2f}  x={xt:7.2f}")


# =============================================================================
# Load train schedules from CSV
# =============================================================================

def load_train_schedules(schedule_csv: str, corridor: CorridorData) -> Tuple[List[TrainRoute], List[TrainRoute]]:
    """
    Load actual train schedules from combined_schedule.csv and map to corridor blocks.
    """
    df_schedule = pd.read_csv(schedule_csv)
    
    # Create a mapping of station pairs to block_ids for each direction
    station_pair_to_block: Dict[Tuple[str, str, str], str] = {}
    for b in corridor.blocks.values():
        key = (b.from_station, b.to_station, b.direction)
        station_pair_to_block[key] = b.block_id
    
    # Group by train_id
    train_groups = df_schedule.groupby('train id')
    
    p_trains = []
    f_trains = []
    
    for train_id, group in train_groups:
        # Sort by sequence to get correct order
        group = group.sort_values('sequence')
        
        # Get train properties
        train_class = group['class'].iloc[0] if 'class' in group.columns else "UNKNOWN"
        direction = group['direction'].iloc[0] if 'direction' in group.columns else "UP"
        
        # Determine train type (passenger vs freight)
        # Passenger trains typically have classes like PEXP, MEX, SUF, etc.
        # For now, we'll treat all trains in combined_schedule as passenger
        # You can add freight trains from the freight CSV later
        train_type = "PASSENGER"
        
        # Build list of blocks for this train's route
        blocks = []
        stations = group['station code'].tolist()
        
        for i in range(len(stations) - 1):
            from_stn = stations[i]
            to_stn = stations[i + 1]
            
            # Look up the block_id for this station pair and direction
            key = (from_stn, to_stn, direction)
            if key in station_pair_to_block:
                blocks.append(station_pair_to_block[key])
        
        # Only add trains that have valid blocks
        if blocks:
            route = TrainRoute(
                train_id=str(train_id),
                train_type=train_type,
                direction=direction,
                blocks=blocks
            )
            
            if train_type == "PASSENGER":
                p_trains.append(route)
            else:
                f_trains.append(route)
    
    return p_trains, f_trains


def load_freight_trains(freight_csv: str, corridor: CorridorData) -> List[TrainRoute]:
    """
    Load freight train schedules from the freight CSV file.
    """
    try:
        df_freight = pd.read_csv(freight_csv)
        
        # Create station pair to block mapping
        station_pair_to_block: Dict[Tuple[str, str, str], str] = {}
        for b in corridor.blocks.values():
            key_dn = (b.from_station, b.to_station, "DN")
            key_up = (b.to_station, b.from_station, "UP")
            station_pair_to_block[key_dn] = b.block_id
            # For UP direction, we might need the reverse block
            if b.direction == "UP":
                station_pair_to_block[key_up] = b.block_id
        
        # Group by LoadId (unique freight train identifier)
        freight_trains = []
        if 'LoadId' in df_freight.columns and 'Sttn' in df_freight.columns:
            train_groups = df_freight.groupby('LoadId')
            
            for train_id, group in train_groups:
                # Sort by arrival time or sequence
                if 'Arrival Time' in group.columns:
                    group = group.sort_values('Arrival Time')
                
                stations = group['Sttn'].tolist()
                blocks = []
                
                # Infer direction based on station sequence
                # For simplicity, assume DN direction
                direction = "DN"
                
                for i in range(len(stations) - 1):
                    from_stn = stations[i]
                    to_stn = stations[i + 1]
                    
                    # Try both directions
                    for dir_try in ["DN", "UP"]:
                        key = (from_stn, to_stn, dir_try)
                        if key in station_pair_to_block:
                            blocks.append(station_pair_to_block[key])
                            direction = dir_try
                            break
                
                if blocks:
                    freight_trains.append(TrainRoute(
                        train_id=f"F_{train_id}",
                        train_type="FREIGHT",
                        direction=direction,
                        blocks=blocks
                    ))
        
        return freight_trains
    except Exception as e:
        print(f"Warning: Could not load freight trains: {e}")
        return []


# =============================================================================
# Main
# =============================================================================

def main():
    print("Loading corridor_clean.csv ...")
    corridor = load_corridor_data("corridor_clean.csv")
    print(f"Loaded {len(corridor.stations)} stations, {len(corridor.blocks)} blocks")

    # Load actual train schedules
    print("Loading train schedules from combined_schedule.csv ...")
    p_trains, _ = load_train_schedules("combined_schedule.csv", corridor)
    print(f"Loaded {len(p_trains)} passenger trains")
    
    # Load freight trains
    print("Loading freight trains ...")
    f_trains = load_freight_trains("data/Freight/WAT_GOODS_TRAIN_AUG25_01082025_27082025 - WAT_GOODS_TRAIN_AUG25_01082025_27082025.csv", corridor)
    print(f"Loaded {len(f_trains)} freight trains (total)")
    
    # Limit freight trains for testing (first 10)
    f_trains = f_trains[:10]
    print(f"Using {len(f_trains)} freight trains for optimization")

    build_and_solve_milp(corridor, p_trains, f_trains, horizon=12 * 60.0)  # 12-hour window


if __name__ == "__main__":
    main()
