from fastapi import APIRouter, Depends

from middleware.auth import get_current_user
from models.user import User
from schemas.user import DashboardResponse, DashboardSummary, UserResponse

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(current_user: User = Depends(get_current_user)):
    return DashboardResponse(
        message=f"Welcome back, {current_user.name}!",
        user=UserResponse.model_validate(current_user),
        summary=DashboardSummary(
            account_status="Active",
            auth_method="JWT (httpOnly cookie)",
            profile_image_status=(
                "Uploaded" if current_user.profile_image else "Not uploaded yet"
            ),
        ),
    )
