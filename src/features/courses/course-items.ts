// A course's content as the rows of its lists.
import { formatClock } from "@/constants/regex";
import { COURSE_ITEM_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";

const joined = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

export const moduleItems = (course: CourseDetail) =>
  course.modules.map((row) => ({
    id: row.id,
    title: row.title,
    detail: joined([
      row.lectureCount === null ? null : TEXT.lectureCount(row.lectureCount),
      row.estimatedDuration,
      row.topics,
    ]),
    values: {
      title: row.title,
      topics: row.topics ?? "",
      lectureCount: String(row.lectureCount ?? ""),
      estimatedDuration: row.estimatedDuration ?? "",
    },
  }));

export const lectureItems = (course: CourseDetail) =>
  course.lectures.map((row) => {
    const duration = row.durationSeconds === null ? "" : formatClock(row.durationSeconds);
    return {
      id: row.id,
      title: row.title,
      detail: joined([duration, row.topicTag, row.videoUrl]),
      values: {
        title: row.title,
        videoUrl: row.videoUrl,
        duration,
        topicTag: row.topicTag ?? "",
      },
    };
  });

export const featureItems = (course: CourseDetail) =>
  course.features.map(({ id, title, shortNote, isLinked, isReusable, courseCount }) => ({
    id,
    title,
    detail: shortNote,
    values: { title, shortNote: shortNote ?? "", isReusable },
    isLinked,
    isReusable,
    courseCount,
  }));

export const faqItems = (course: CourseDetail) =>
  course.faqs.map(({ id, question, answer, isLinked, isReusable, courseCount }) => ({
    id,
    title: question,
    detail: answer,
    values: { question, answer, isReusable },
    isLinked,
    isReusable,
    courseCount,
  }));
