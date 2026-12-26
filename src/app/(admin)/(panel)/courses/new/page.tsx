import type { Metadata } from "next";
import { connection } from "next/server";
import { TARGET_YEARS } from "@/constants";
import { StepBasics } from "@/features/courses/components/step-basics";
import { currentYear } from "@/lib/date";
import { yearRange } from "@/lib/utils";
import { COURSE_FORM_MESSAGES } from "@/messages";

export const metadata: Metadata = { title: COURSE_FORM_MESSAGES.addTitle };

export default async function NewCoursePage() {
  // Rendered per request, so the years offered move on with the calendar.
  await connection();
  return <StepBasics course={null} years={yearRange(currentYear(), 0, TARGET_YEARS.ahead)} />;
}
