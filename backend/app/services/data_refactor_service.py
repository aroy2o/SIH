from typing import Dict, Any, List
from app.models.schemas import RailwayNetworkRequest, TrainSchema, StationSchema, BlockSchema
import uuid

class DataRefactorService:
    @staticmethod
    def refactor_data(raw_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Refactors and sanitizes input data to match the RailwayNetworkRequest schema.
        Handles missing fields, incorrect types, and generates default values.
        """
        refactored = {
            "metadata": raw_data.get("metadata", {
                "corridor_name": "Unknown Corridor",
                "description": "Imported Data",
                "reference_time": "2025-01-01T00:00:00"
            }),
            "stations": [],
            "blocks": [],
            "trains": [],
            "section_speed_profiles": raw_data.get("section_speed_profiles", {}),
            "dwell_profiles": raw_data.get("dwell_profiles", {}),
            "what_if_parameters": raw_data.get("what_if_parameters", {})
        }

        # 1. Refactor Stations
        raw_stations = raw_data.get("stations", [])
        for s in raw_stations:
            station = {
                "id": str(s.get("id", f"STN_{uuid.uuid4().hex[:4]}")),
                "name": str(s.get("name", "Unknown Station")),
                "distance_km": float(s.get("distance_km", 0.0)),
                "has_loop": bool(s.get("has_loop", False)),
                "platform_count": int(s.get("platform_count", 2)),
                "loop_platforms": int(s.get("loop_platforms", 1))
            }
            refactored["stations"].append(station)
        
        # Sort stations by distance if they are not sorted
        refactored["stations"].sort(key=lambda x: x["distance_km"])

        # 2. Refactor Blocks (or generate if missing)
        raw_blocks = raw_data.get("blocks", [])
        if not raw_blocks and len(refactored["stations"]) > 1:
            # Auto-generate blocks between stations if missing
            for i in range(len(refactored["stations"]) - 1):
                stn_a = refactored["stations"][i]
                stn_b = refactored["stations"][i+1]
                dist = stn_b["distance_km"] - stn_a["distance_km"]
                block = {
                    "id": f"BLK_{stn_a['id']}_{stn_b['id']}",
                    "from": stn_a["id"],
                    "to": stn_b["id"],
                    "length_km": round(dist, 2),
                    "line_type": "double",
                    "signalling": "ABS",
                    "headway_min": 5
                }
                refactored["blocks"].append(block)
        else:
            for b in raw_blocks:
                block = {
                    "id": str(b.get("id", f"BLK_{uuid.uuid4().hex[:4]}")),
                    "from": str(b.get("from", "")),
                    "to": str(b.get("to", "")),
                    "length_km": float(b.get("length_km", 10.0)),
                    "line_type": str(b.get("line_type", "double")),
                    "signalling": str(b.get("signalling", "ABS")),
                    "headway_min": float(b.get("headway_min", 5))
                }
                refactored["blocks"].append(block)

        # 3. Refactor Trains
        raw_trains = raw_data.get("trains", [])
        for t in raw_trains:
            train = {
                "id": str(t.get("id", f"TRN_{uuid.uuid4().hex[:4]}")),
                "category": str(t.get("category", "MAIL_EXPRESS")),
                "name": str(t.get("name", "Unnamed Train")),
                "direction": str(t.get("direction", "UP")),
                "origin": str(t.get("origin", refactored["stations"][0]["id"] if refactored["stations"] else "")),
                "destination": str(t.get("destination", refactored["stations"][-1]["id"] if refactored["stations"] else "")),
                "scheduled_departure": t.get("scheduled_departure", "08:00"),
                "route_stations": t.get("route_stations", [])
            }
            
            # Auto-fill route if missing
            if not train["route_stations"] and refactored["stations"]:
                # Simple assumption: stops at all stations
                train["route_stations"] = [s["id"] for s in refactored["stations"]]
                
            refactored["trains"].append(train)

        return refactored
