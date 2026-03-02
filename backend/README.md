# Railway Time-Distance Graph API

A production-ready FastAPI backend for generating railway time-distance graphs from network data.

## Features

- 🚆 **Graph Generation**: Create time-distance visualizations from railway network data
- ⚠️ **Conflict Detection**: Automatically detect headway violations and head-on conflicts
- 📊 **Multiple Formats**: Export graphs as PNG, SVG, PDF, or JPEG
- 📈 **Network Analysis**: Get KPIs and metrics without generating graphs
- 🔗 **Base64 Support**: Get graph images as base64-encoded strings for frontend integration
- 🐳 **Docker Ready**: Containerized for easy deployment

## 🚀 Quick Usage Example

To generate a graph immediately using `curl`:

```bash
# Generate a PNG graph from your data.json file
curl -X 'POST' \
  'http://localhost:8000/api/v1/graph/generate?format=png&width=15&height=10' \
  -H 'accept: image/png' \
  -H 'Content-Type: multipart/form-data' \
  -F 'file=@data.json;type=application/json' \
  --output graph.png
```

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI application factory
│   ├── api/
│   │   ├── __init__.py
│   │   ├── dependencies.py     # Shared dependencies
│   │   └── routes/
│   │       ├── __init__.py
│   │       ├── graph.py        # Graph generation endpoints
│   │       └── health.py       # Health check endpoints
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py           # Configuration management
│   │   └── logging.py          # Logging setup
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py          # Pydantic schemas
│   └── services/
│       ├── __init__.py
│       └── graph_service.py    # Core graph engine service
├── data.json                   # Sample data
├── data1.json                  # Sample data
├── graph_engine.py             # Original standalone engine
├── requirements.txt
├── run.py                      # Application entry point
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## Quick Start

### Local Development

1. **Create a virtual environment**:
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Copy environment file**:
   ```bash
   cp .env.example .env
   ```

4. **Run the server**:
   ```bash
   python run.py
   # Or directly with uvicorn:
   uvicorn app.main:app --reload
   ```

5. **Access the API**:
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc
   - Health Check: http://localhost:8000/health

### Docker Deployment

```bash
# Build and run
docker-compose up -d

# For development with hot reload
docker-compose --profile dev up api-dev
```

## API Endpoints

### Graph Generation

#### `POST /api/v1/graph/generate`

Generate a railway time-distance graph and return as an image.

**Query Parameters**:
- `width` (int, 6-30): Figure width in inches (default: 14)
- `height` (int, 4-20): Figure height in inches (default: 10)
- `dpi` (int, 72-300): Resolution in DPI (default: 150)
- `show_conflicts` (bool): Highlight conflicts on graph (default: true)
- `format` (string): Output format - png, svg, pdf, jpeg (default: png)
- `title` (string): Custom graph title

**Request Body**: Railway network data (see schema below)

**Response**: Image file in specified format

#### `POST /api/v1/graph/generate-with-metadata`

Generate a graph and return as base64-encoded image with metadata.

**Request Body**:
```json
{
  "network_data": { ... },
  "options": {
    "width": 14,
    "height": 10,
    "dpi": 150,
    "show_conflicts": true,
    "format": "png"
  }
}
```

**Response**:
```json
{
  "success": true,
  "image": {
    "data": "base64-encoded-image",
    "format": "png",
    "mime_type": "image/png"
  },
  "metadata": {
    "network_name": "Mumbai-Pune Corridor",
    "reference_time": "2025-01-15T05:30:00",
    "total_trains": 5
  },
  "kpis": {
    "total_stations": 5,
    "total_block_sections": 4,
    "passenger_trains": 3,
    "freight_trains": 2,
    "total_conflicts": 1
  },
  "conflicts": [...]
}
```

#### `POST /api/v1/graph/analyze`

Analyze the railway network without generating a graph.

#### `POST /api/v1/graph/data`

Get raw graph data (stations, trajectories, conflicts) for frontend plotting (e.g., with Chart.js).

**Request Body**: Railway network data (same as generate).

**Response**:
```json
{
  "stations": [...],
  "trajectories": [
    {
      "train_id": "12345",
      "train_name": "Express",
      "points": [
        {"time": 0.0, "distance": 0.0},
        {"time": 30.0, "distance": 50.0}
      ],
      "color": "#1f77b4"
    }
  ],
  "conflicts": [...],
  "reference_time": "2025-01-15T06:00:00",
  "kpis": {...}
}
```

### Health Check

#### `GET /health`

Check API health status.

#### `GET /`

Root endpoint with API information.

## Request Data Schema

```json
{
  "metadata": {
    "network_name": "Mumbai-Pune Corridor",
    "reference_time": "2025-01-15T05:30:00",
    "timezone": "Asia/Kolkata"
  },
  "stations": [
    {
      "station_id": "CSTM",
      "station_name": "Mumbai CST",
      "distance_from_origin_km": 0.0,
      "station_type": "major_junction",
      "platforms": 18,
      "can_cross": true,
      "has_loop": false
    }
  ],
  "block_sections": [
    {
      "block_id": "BLK_CSTM_KYN",
      "from_station": "CSTM",
      "to_station": "KYN",
      "length_km": 54.3,
      "number_of_lines": 4,
      "line_type": "quadruple_line",
      "block_boundaries": []
    }
  ],
  "signalling_system": {
    "block_sections": [
      {
        "block_id": "BLK_CSTM_KYN",
        "signalling_type": "automatic_block",
        "minimum_headway_minutes": 3.0,
        "approach_locking_seconds": 120
      }
    ]
  },
  "passenger_schedule": {
    "trains": [
      {
        "train_number": "12123",
        "train_name": "Deccan Queen",
        "train_type": "Superfast",
        "direction": "down",
        "schedule": [
          {
            "station_code": "CSTM",
            "departure": "07:15:00",
            "platform": 1
          }
        ]
      }
    ]
  },
  "freight_historical_data": {
    "trains": [...]
  }
}
```

## Example Usage

### Using curl

```bash
# Generate graph (returns image)
curl -X POST "http://localhost:8000/api/v1/graph/generate?format=png" \
  -H "Content-Type: application/json" \
  -d @data1.json \
  --output graph.png

# Generate graph with metadata (returns JSON)
curl -X POST "http://localhost:8000/api/v1/graph/generate-with-metadata" \
  -H "Content-Type: application/json" \
  -d '{"network_data": '"$(cat data1.json)"'}' | jq .

# Analyze network
curl -X POST "http://localhost:8000/api/v1/graph/analyze" \
  -H "Content-Type: application/json" \
  -d @data1.json | jq .
```

### Using Python

```python
import requests
import base64
from PIL import Image
from io import BytesIO

# Load network data
with open('data1.json', 'r') as f:
    network_data = json.load(f)

# Generate graph with metadata
response = requests.post(
    'http://localhost:8000/api/v1/graph/generate-with-metadata',
    json={'network_data': network_data}
)

result = response.json()

# Decode and display image
image_data = base64.b64decode(result['image']['data'])
image = Image.open(BytesIO(image_data))
image.show()

# Print KPIs
print(result['kpis'])
```

### Using JavaScript (Frontend)

```javascript
const response = await fetch('/api/v1/graph/generate-with-metadata', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ network_data: networkData })
});

const result = await response.json();

// Display image
const img = document.createElement('img');
img.src = `data:${result.image.mime_type};base64,${result.image.data}`;
document.body.appendChild(img);
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_NAME` | Railway Time-Distance Graph API | Application name |
| `APP_VERSION` | 1.0.0 | Application version |
| `DEBUG` | false | Enable debug mode |
| `HOST` | 0.0.0.0 | Server host |
| `PORT` | 8000 | Server port |
| `CORS_ORIGINS` | ["*"] | Allowed CORS origins |
| `LOG_LEVEL` | INFO | Logging level |
| `DEFAULT_FIGURE_WIDTH` | 14 | Default graph width |
| `DEFAULT_FIGURE_HEIGHT` | 10 | Default graph height |
| `DEFAULT_DPI` | 150 | Default graph DPI |

## License

MIT License
