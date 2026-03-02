"""
FastAPI Application Factory
===========================
Main application setup with middleware, routers, and exception handlers.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from fastapi.openapi.utils import get_openapi

from app.core.config import settings
from app.core.logging import logger
from app.api.routes import graph, health, optimization, project
from app.core.database import db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"Debug mode: {settings.DEBUG}")
    
    # Connect to Database
    db.connect()
    
    yield
    
    # Shutdown
    db.close()
    logger.info("Shutting down application")


def create_application() -> FastAPI:
    """Create and configure the FastAPI application."""
    
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="""
## Railway Time-Distance Graph API

A production-ready API for generating railway time-distance graphs from network data.

### Features

- **Graph Generation**: Create time-distance visualizations from railway network data
- **Conflict Detection**: Automatically detect headway violations and head-on conflicts
- **Multiple Formats**: Export graphs as PNG, SVG, PDF, or JPEG
- **Network Analysis**: Get KPIs and metrics without generating graphs
- **Base64 Support**: Get graph images as base64-encoded strings for frontend integration

### Endpoints

- `POST /api/v1/graph/generate` - Generate graph image
- `POST /api/v1/graph/generate-with-metadata` - Generate graph with metadata as JSON
- `POST /api/v1/graph/analyze` - Analyze network without generating graph
- `GET /health` - Health check endpoint
        """,
        openapi_url="/api/v1/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
        allow_methods=settings.CORS_ALLOW_METHODS,
        allow_headers=settings.CORS_ALLOW_HEADERS,
    )
    
    # Include Routers
    app.include_router(health.router, prefix="/api/v1")
    app.include_router(graph.router, prefix="/api/v1")
    app.include_router(optimization.router, prefix="/api/v1")
    app.include_router(project.router, prefix="/api/v1")
    
    return app
    
    # Global exception handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger.exception(f"Unhandled exception: {exc}")
        return JSONResponse(
            status_code=500,
            content={
                "error": "Internal Server Error",
                "detail": str(exc) if settings.DEBUG else "An unexpected error occurred",
                "status_code": 500
            }
        )
    
    # Request logging middleware
    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        logger.debug(f"Request: {request.method} {request.url.path}")
        response = await call_next(request)
        logger.debug(f"Response: {response.status_code}")
        return response
    
    return app


# Create the application instance
app = create_application()
