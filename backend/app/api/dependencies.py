"""
API Dependencies
=================
Shared dependencies for API endpoints.
"""

from app.core.config import settings
from app.core.logging import logger


def get_logger():
    """Dependency to get logger instance."""
    return logger


def get_settings():
    """Dependency to get settings instance."""
    return settings
