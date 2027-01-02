from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    class_tests,
    content,
    courses,
    health,
    materials,
    program_manager,
    projects,
    student,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(program_manager.router)
api_router.include_router(class_tests.router)
api_router.include_router(projects.router)
api_router.include_router(courses.router)
api_router.include_router(materials.router)
api_router.include_router(content.router)
api_router.include_router(student.router)
