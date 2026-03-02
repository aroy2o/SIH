"""
Optimization Router
===================
API endpoints for network optimization.
"""

from fastapi import APIRouter, HTTPException, Body
from app.models.schemas import RailwayNetworkRequest, OptimizationResponse, ErrorResponse
from app.services.optimizer_service import optimize_network
from app.core.logging import logger

router = APIRouter(prefix="/optimize", tags=["Optimization"])

@router.post(
    "/analyze",
    summary="Analyze and Optimize Network",
    description="""
    Analyze the provided railway network data and generate recommendations to improve throughput.
    Returns a list of actionable insights (e.g., infrastructure upgrades, schedule changes).
    """,
    response_model=OptimizationResponse,
    responses={
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    }
)
async def analyze_network(
    request: RailwayNetworkRequest = Body(..., description="Railway network data")
):
    """
    Analyze network and return optimization recommendations.
    """
    try:
        logger.info("Received optimization request")
        
        recommendations = await optimize_network(request)
        
        return OptimizationResponse(recommendations=recommendations)
        
    except Exception as e:
        logger.error(f"Error optimizing network: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
