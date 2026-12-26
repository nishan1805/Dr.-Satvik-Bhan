import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { TARGET_YEARS } from "@/constants";
import { CourseSummaryBlocks } from "@/features/courses/components/course-summary";
import { ReviewStep } from "@/features/courses/components/publish-panel";
import { StepBasics } from "@/features/courses/components/step-basics";
import { StepContent } from "@/features/courses/components/step-content";
import { StepExtras } from "@/features/courses/components/step-extras";
import { StepPricing } from "@/features/courses/components/step-pricing";
import { currentYear, formatFullDateTime } from "@/lib/date";
import { AppError } from "@/lib/errors";
import { yearRange } from "@/lib/utils";
import { COURSE_FORM_MESSAGES } from "@/messages";
import { getCourse, type CourseDetail } from "@/modules/courses/course-editor.service";

export const metadata: Metadata = { title: COURSE_FORM_MESSAGES.editTitle };

async function findOr404(id: string): Promise<CourseDetail> {
  if (!z.uuid().safeParse(id).success) notFound();
  try {
    return await getCourse(id);
  } catch (error) {
    if (error instanceof AppError) notFound();
    throw error;
  }
}

/** This year and the next three, plus any year the course already has. */
function yearsFor(course: CourseDetail): number[] {
  const offered = yearRange(currentYear(), 0, TARGET_YEARS.ahead);
  return [...new Set([...offered, ...course.targetYears])].sort((a, b) => a - b);
}

const STEPS: Record<string, (course: CourseDetail) => React.ReactNode> = {
  1: (course) => <StepBasics key="1" course={course} years={yearsFor(course)} />,
  2: (course) => <StepPricing key="2" course={course} />,
  3: (course) => <StepContent key="3" course={course} />,
  4: (course) => <StepExtras key="4" course={course} />,
};

export default async function EditCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const [{ id }, { step }] = await Promise.all([params, searchParams]);
  const course = await findOr404(id);
  if (step && step in STEPS) return STEPS[step](course);
  return (
    <ReviewStep
      course={course}
      lastSaved={formatFullDateTime(course.updatedAt)}
      summary={<CourseSummaryBlocks course={course} />}
    />
  );
}
