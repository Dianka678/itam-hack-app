# Экспортируем все роутеры для удобного импорта
from .auth import router as auth_router
from .users import router as users_router
from .hackathons import router as hackathons_router
from .teams import router as teams_router
from .notifications import router as notifications_router
from .admin import router as admin_router

__all__ = [
    "auth_router",
    "users_router", 
    "hackathons_router",
    "teams_router",
    "notifications_router",
    "admin_router"
]