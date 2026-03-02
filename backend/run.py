"""
Application Entry Point
=======================
Run the FastAPI application using Uvicorn.
"""

import uvicorn
from app.core.config import settings


def main():
    """Run the application server."""
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower(),
        access_log=True
    )


if __name__ == "__main__":
    main()
