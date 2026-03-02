"""
Request/Response Schemas
========================
Pydantic models for API request validation and response serialization.
Updated to match the new graph engine data structure.
"""

from typing import List, Dict, Optional, Any, Union
from pydantic import BaseModel, Field
from enum import Enum


# ============== Enums ==============

class ImageFormat(str, Enum):
    """Supported image output formats."""
    PNG = "png"
    SVG = "svg"
    PDF = "pdf"
    JPEG = "jpeg"


# ============== New Data Structure Schemas ==============

class StationSchema(BaseModel):
    """Schema for station data."""
    id: str
    name: str
    distance_km: float
    has_loop: bool = False
    platform_count: int = 2
    loop_platforms: int = 1


class BlockSchema(BaseModel):
    """Schema for block section data."""
    id: str
    from_station: str = Field(..., alias="from")
    to_station: str = Field(..., alias="to")
    length_km: float
    line_type: str
    signalling: str
    headway_min: float
    speed_restrictions: List[Dict[str, Any]] = []


class TrainSchema(BaseModel):
    """Schema for train data."""
    id: str
    category: str
    name: str
    direction: str
    origin: str
    destination: str
    scheduled_departure: Optional[str] = None
    scheduled_arrival: Optional[str] = None
    earliest_departure: Optional[str] = None
    max_delay_min: Optional[float] = None
    priority: Optional[int] = None
    route_stations: List[str]


class SectionSpeedProfilesSchema(BaseModel):
    """Schema for section speed profiles."""
    PASSENGER: Optional[Dict[str, float]] = None
    EXPRESS: Optional[Dict[str, float]] = None
    FREIGHT: Optional[Dict[str, float]] = None


class DwellProfilesSchema(BaseModel):
    """Schema for dwell profiles."""
    PASSENGER: Optional[Dict[str, Any]] = None
    FREIGHT: Optional[Dict[str, Any]] = None


class WhatIfParametersSchema(BaseModel):
    """Schema for What-If analysis parameters."""
    allow_new_loops: bool = True
    allow_headway_change: bool = True
    allow_speed_change: bool = True
    allow_IBS_insertion: bool = True
    allow_route_change: bool = False


class MetadataSchema(BaseModel):
    """Schema for network metadata."""
    corridor_name: Optional[str] = None
    description: Optional[str] = None
    reference_time: Optional[str] = None


class RailwayNetworkRequest(BaseModel):
    """Complete railway network data request schema."""
    metadata: Optional[MetadataSchema] = None
    stations: List[StationSchema]
    blocks: List[BlockSchema]
    section_speed_profiles: Optional[SectionSpeedProfilesSchema] = None
    dwell_profiles: Optional[DwellProfilesSchema] = None
    trains: List[TrainSchema]
    what_if_parameters: Optional[WhatIfParametersSchema] = None


class OptimizationRecommendationSchema(BaseModel):
    """Schema for optimization recommendation."""
    type: str
    description: str
    impact: str
    throughput_gain: str
    details: Optional[Dict[str, Any]] = None

class OptimizationResponse(BaseModel):
    """Schema for optimization response."""
    recommendations: List[OptimizationRecommendationSchema]


# ============== Graph Options Schema ==============

class GraphOptionsSchema(BaseModel):
    """Options for graph generation."""
    width: Optional[int] = Field(default=14, ge=6, le=30, description="Figure width in inches")
    height: Optional[int] = Field(default=10, ge=4, le=20, description="Figure height in inches")
    dpi: Optional[int] = Field(default=150, ge=72, le=300, description="Resolution in DPI")
    show_conflicts: Optional[bool] = Field(default=True, description="Highlight conflicts on graph")
    show_train_labels: Optional[bool] = Field(default=True, description="Show train labels")
    show_legend: Optional[bool] = Field(default=True, description="Show legend")
    format: Optional[ImageFormat] = Field(default=ImageFormat.PNG, description="Output image format")
    title: Optional[str] = Field(default=None, description="Custom graph title")


class GraphGenerationRequest(BaseModel):
    """Request schema for graph generation endpoint."""
    network_data: RailwayNetworkRequest
    options: Optional[GraphOptionsSchema] = Field(default_factory=GraphOptionsSchema)


# ============== Response Schemas ==============

class ConflictSchema(BaseModel):
    """Schema for detected conflict."""
    type: str
    train1_id: str
    train2_id: str
    location: str
    time_min: float
    severity: str
    description: str


class KPISchema(BaseModel):
    """Schema for Key Performance Indicators."""
    total_stations: int
    total_blocks: int
    total_trains: int
    total_conflicts: int
    critical_conflicts: int
    warning_conflicts: int


class TrajectoryPoint(BaseModel):
    """Point in a train trajectory."""
    time: float
    distance: float


class TrainTrajectory(BaseModel):
    """Trajectory data for a single train."""
    train_id: str
    train_name: str
    train_type: str
    points: List[TrajectoryPoint]
    color: Optional[str] = None


class GraphDataResponse(BaseModel):
    """Response schema for raw graph data."""
    stations: List[StationSchema]
    trajectories: List[TrainTrajectory]
    conflicts: List[ConflictSchema]
    kpis: KPISchema


class GraphMetadataResponse(BaseModel):
    """Metadata included in graph response."""
    network_name: Optional[str]
    reference_time: Optional[str]
    total_trains: int
    conflicts_detected: int
    kpis: KPISchema


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    version: str
    service: str


class ErrorResponse(BaseModel):
    """Error response schema."""
    error: str
    detail: str
    status_code: int
