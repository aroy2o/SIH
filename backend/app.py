import json
import random
from datetime import datetime, timedelta

# --- CONFIGURATION ---
NUM_STATIONS = 40
NUM_TRAINS = 320  # You requested 300+
START_TIME_STR = "00:00"

# --- HELPER FUNCTIONS ---
def generate_time(start_hour, window_hours):
    """Generates a random time string HH:MM within a window."""
    start = datetime.strptime(f"2025-01-01 {start_hour}", "%Y-%m-%d %H:%M")
    random_minutes = random.randint(0, window_hours * 60)
    new_time = start + timedelta(minutes=random_minutes)
    return new_time.strftime("%H:%M")

def get_route(origin_idx, dest_idx, all_stations):
    """Returns list of station IDs between origin and dest."""
    if origin_idx < dest_idx:
        # UP direction
        return [s['id'] for s in all_stations[origin_idx : dest_idx+1]]
    else:
        # DOWN direction (reverse list)
        subset = all_stations[dest_idx : origin_idx+1]
        return [s['id'] for s in subset[::-1]]

# --- DATA GENERATION ---

# 1. Generate Stations
stations = []
current_dist = 0.0
for i in range(NUM_STATIONS):
    # Random distance between stations (5km to 15km)
    if i > 0:
        current_dist += round(random.uniform(5.0, 15.0), 1)
    
    station_id = f"STN_{i+1:02d}"
    stations.append({
        "id": station_id,
        "name": f"Station {i+1}",
        "distance_km": round(current_dist, 1),
        # Every 4th station is a major junction (has loop), others random
        "has_loop": True if i % 4 == 0 else random.choice([True, False])
    })

# 2. Generate Blocks (Connecting Stations)
blocks = []
for i in range(len(stations) - 1):
    src = stations[i]
    dst = stations[i+1]
    
    # Randomize line characteristics
    is_double = random.choice([True, True, False]) # Weight towards double line
    
    blocks.append({
        "id": f"{src['id']}_{dst['id']}",
        "from": src['id'],
        "to": dst['id'],
        "length_km": round(dst['distance_km'] - src['distance_km'], 1),
        "line_type": "double" if is_double else "single",
        "signalling": random.choice(["ABS", "ABS", "IBS"]), # Mostly ABS
        "headway_min": random.randint(3, 7)
    })

# 3. Generate Trains
trains = []
categories = ["PASSENGER", "EXPRESS", "FREIGHT"]

for i in range(1, NUM_TRAINS + 1):
    cat = random.choice(categories)
    
    # Pick random Origin and Destination
    # Ensure they aren't the same
    origin_idx = random.randint(0, NUM_STATIONS - 1)
    dest_idx = random.randint(0, NUM_STATIONS - 1)
    while origin_idx == dest_idx:
        dest_idx = random.randint(0, NUM_STATIONS - 1)
        
    direction = "UP" if origin_idx < dest_idx else "DOWN"
    route = get_route(origin_idx, dest_idx, stations)
    
    train_obj = {
        "id": f"T{i:03d}", # e.g., T001
        "category": cat,
        "name": f"{stations[origin_idx]['name']} - {stations[dest_idx]['name']} {cat.title()}",
        "direction": direction,
        "origin": stations[origin_idx]['id'],
        "destination": stations[dest_idx]['id'],
        "route_stations": route
    }

    # Scheduling
    start_time = generate_time("00:00", 23) # Random time across 24 hours
    
    if cat == "FREIGHT":
        train_obj["earliest_departure"] = start_time
        train_obj["priority"] = random.randint(1, 3)
    else:
        train_obj["scheduled_departure"] = start_time
        # Simplified arrival calculation (just for schema validity)
        # Real calculation requires physics, here we just add arbitrary time
        duration_min = int(abs(stations[dest_idx]['distance_km'] - stations[origin_idx]['distance_km']) * 1.5)
        arrival_dt = datetime.strptime(start_time, "%H:%M") + timedelta(minutes=duration_min)
        train_obj["scheduled_arrival"] = arrival_dt.strftime("%H:%M")
        train_obj["max_delay_min"] = random.randint(2, 10)

    trains.append(train_obj)

# 4. Assemble Final JSON
full_data = {
    "metadata": {
        "corridor_name": "Mega-Freight Backbone",
        "description": "Large scale dataset for simulation testing.",
        "reference_time": "2025-01-01T00:00:00"
    },
    "stations": stations,
    "blocks": blocks,
    # Reuse static profiles from your example
    "section_speed_profiles": {
        "PASSENGER": { "main_speed_kmh": 100, "loop_speed_kmh": 35 },
        "EXPRESS": { "main_speed_kmh": 130, "loop_speed_kmh": 45 },
        "FREIGHT": { "main_speed_kmh": 75, "loop_speed_kmh": 30 }
    },
    "dwell_profiles": {
        "PASSENGER": { "default_dwell_min": 2, "station_specific": {} },
        "FREIGHT": { "default_dwell_min": 10, "station_specific": {} }
    },
    "trains": trains,
    "what_if_parameters": {
        "allow_new_loops": True,
        "allow_headway_change": True,
        "allow_speed_change": True,
        "allow_IBS_insertion": True,
        "allow_route_change": False
    }
}

# Write to file
filename = "large_rail_network.json"
with open(filename, "w") as f:
    json.dump(full_data, f, indent=2)

print(f"Successfully generated '{filename}' with {len(trains)} trains and {len(stations)} stations.")