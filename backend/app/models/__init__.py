from app.db.base import Base
from app.models.auth import (
    StaffUser,
    StudentLessonProgress,
    StudentQuizAttempt,
    User,
    UserSession,
    WhatsAppOtp,
)
from app.models.class_test import (
    ClassTest,
    ClassTestAttempt,
    ClassTestFile,
    ClassTestUnlockCode,
)
from app.models.course import Course, CourseDay
from app.models.content import Lesson, Quiz, QuizQuestion
from app.models.material import CourseMaterial
from app.models.project import CourseProject, ProjectFile, ProjectSubmission

__all__ = [
    "Base",
    "Course",
    "CourseDay",
    "Lesson",
    "Quiz",
    "QuizQuestion",
    "CourseMaterial",
    "CourseProject",
    "ProjectFile",
    "ProjectSubmission",
    "ClassTest",
    "ClassTestFile",
    "ClassTestUnlockCode",
    "ClassTestAttempt",
    "StaffUser",
    "User",
    "UserSession",
    "WhatsAppOtp",
    "StudentLessonProgress",
    "StudentQuizAttempt",
]
