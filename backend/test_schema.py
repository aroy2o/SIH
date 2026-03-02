
import json
from app.models.schemas import RailwayNetworkRequest

try:
    with open('data.json', 'r') as f:
        data = json.load(f)
    
    model = RailwayNetworkRequest(**data)
    print("Validation successful!")
except Exception as e:
    print(f"Validation failed: {e}")
