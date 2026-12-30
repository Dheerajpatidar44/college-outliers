from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    content,
    courses,
    health,
    materials,
    program_manager,
    student,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(program_manager.router)
api_router.include_router(courses.router)
api_router.include_router(materials.router)
api_router.include_router(content.router)
api_router.include_router(student.router)
