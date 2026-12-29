import { Suspense } from "react";
import { notFound } from "next/navigation";
import { COURSES, getCourseById } from "@/data/courses";
import { CourseViewer } from "@/components/courses/course-viewer";

export function generateStaticParams() {
  return COURSES.map((course) => ({ courseId: course.id }));
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const course = getCourseById(courseId);

  if (!course) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="h-screen bg-[#F5F7FA]" />}>
      <CourseViewer course={course} />
    </Suspense>
  );
}
