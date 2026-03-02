"""
Health Check Router
===================
Health and status endpoints for the API.
"""

from fastapi import APIRouter
from app.models.schemas import HealthResponse
from app.core.config import settings

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Health Check",
    description="Check if the API service is healthy and running."
)
async def health_check():
    """Return health status of the API."""
    return HealthResponse(
        status="healthy",
        version=settings.APP_VERSION,
        service=settings.APP_NAME
    )


@router.get(
    "/",
    summary="Root Endpoint",
    description="Welcome endpoint with API information."
)
async def root():
    """Return API welcome message and basic info."""
    return {
        "message": f"Welcome to {settings.APP_NAME}",
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "redoc": "/redoc",
        "health": "/health"
    }
