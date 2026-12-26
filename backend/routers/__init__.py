from routers.auth import router as auth_router
from routers.dashboard import router as dashboard_router
from routers.users import router as users_router

__all__ = ["auth_router", "dashboard_router", "users_router"]
