from fastapi import APIRouter

from app.db.session import ping_database
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    ok, error = ping_database()
    return HealthResponse(
        status="ok" if ok else "degraded",
        database="ok" if ok else "unreachable",
        detail=error,
    )
