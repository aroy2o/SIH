"""
Graph Router
============
API endpoints for railway graph generation.
"""

import json
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Body
from fastapi.responses import Response, JSONResponse

from app.models.schemas import (
    RailwayNetworkRequest,
    GraphDataResponse,
    ErrorResponse,
    GraphOptionsSchema,
    ImageFormat
)
from app.services.graph_service import create_graph_service, generate_graph_image_service
from app.core.logging import logger

router = APIRouter(prefix="/graph", tags=["Graph Generation"])

@router.post(
    "/generate",
    summary="Generate Graph Image",
    description="""
    Generate a static image of the time-distance graph.
    Accepts a JSON file upload containing the railway network data.
    Returns a PNG/SVG image.
    """,
    responses={
        200: {
            "content": {"image/png": {}},
            "description": "Generated graph image"
        },
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def generate_graph(
    file: UploadFile = File(...),
    width: int = Query(14, ge=6, le=30, description="Width in inches"),
    height: int = Query(10, ge=4, le=20, description="Height in inches"),
    show_conflicts: bool = Query(True, description="Highlight conflicts"),
    show_train_labels: bool = Query(True, description="Show train labels"),
    show_legend: bool = Query(True, description="Show legend"),
    format: ImageFormat = Query(ImageFormat.PNG, description="Output format"),
    title: Optional[str] = Query(None, description="Graph title")
):
    """
    Generate graph image from uploaded JSON data.
    """
    try:
        logger.info(f"Received graph generation request with file: {file.filename}")
        
        # Read and parse JSON file
        content = await file.read()
        try:
            data = json.loads(content)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid JSON file")
            
        # Validate against schema
        try:
            request_data = RailwayNetworkRequest(**data)
        except Exception as e:
            logger.error(f"Validation error: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Schema validation failed: {str(e)}")
            
        # Create options
        options = GraphOptionsSchema(
            width=width,
            height=height,
            show_conflicts=show_conflicts,
            show_train_labels=show_train_labels,
            show_legend=show_legend,
            format=format,
            title=title
        )
        
        # Generate image
        image_bytes, mime_type = await generate_graph_image_service(request_data, options)
        
        return Response(content=image_bytes, media_type=mime_type)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating graph: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post(
    "/data",
    summary="Get Raw Graph Data",
    description="""
    Get the raw data required to plot the time-distance graph on the frontend.
    Accepts a JSON file upload containing the railway network data.
    Returns stations, train trajectories, and conflicts.
    """,
    response_model=GraphDataResponse,
    responses={
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_graph_data(
    file: UploadFile = File(...)
):
    """
    Get raw graph data for frontend plotting.
    """
    try:
        logger.info(f"Received graph data request with file: {file.filename}")
        
        # Read and parse JSON file
        content = await file.read()
        try:
            data = json.loads(content)
        except json.JSONDecodeError:
            raise ValueError("Invalid JSON file format")
            
        # Validate against schema
        try:
            network_data = RailwayNetworkRequest(**data)
        except Exception as e:
             raise ValueError(f"Schema validation failed: {str(e)}")
        
        # Generate graph data
        graph_data = await create_graph_service(network_data)
        
        logger.info("Graph data retrieved successfully")
        return graph_data
        
    except ValueError as e:
        logger.error(f"Validation error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception(f"Error retrieving graph data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.post(
    "/data-json",
    summary="Get Raw Graph Data from JSON",
    description="""
    Get the raw data required to plot the time-distance graph on the frontend.
    Accepts a JSON body containing the railway network data.
    Returns stations, train trajectories, and conflicts.
    """,
    response_model=GraphDataResponse,
    responses={
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def get_graph_data_json(
    request: RailwayNetworkRequest = Body(..., description="Railway network data")
):
    """
    Get graph data from JSON body.
    """
    try:
        logger.info("Received graph data request (JSON body)")
        
        # Generate graph data
        graph_data = await create_graph_service(request)
        
        return graph_data
        
    except Exception as e:
        logger.error(f"Error generating graph data: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
