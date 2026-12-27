import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { WEBSITE_COURSE_PATH } from "@/constants";
import {
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGE_LABELS,
  COURSE_MODE_LABELS,
  STUDENT_TYPE_LABELS,
} from "@/constants/enum";
import { editCoursePath } from "@/constants/paths";
import { formatClock } from "@/constants/regex";
import { formatFileSize, formatRupees, toModeNames } from "@/lib/utils";
import {
  COURSE_FORM_MESSAGES as FORM,
  COURSE_ITEM_MESSAGES as ITEMS,
  COURSE_REVIEW_MESSAGES as TEXT,
} from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";

// Server component: everything saved about a course, one block per wizard step.

type Row = [label: string, value: ReactNode];

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-subtle">{label}</dt>
          <dd className="break-words text-sm text-text">{value || FORM.notSet}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({
  courseId,
  step,
  children,
}: {
  courseId: string;
  step: number;
  children: ReactNode;
}) {
  const title = FORM.steps[step - 1];
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line-soft bg-white p-4 sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        <Link
          href={editCoursePath(courseId, step)}
          aria-label={TEXT.editSection(title)}
          className="flex min-h-11 items-center px-2 text-xs font-medium text-brand-500 sm:min-h-8"
        >
          {TEXT.edit}
        </Link>
      </header>
      {children}
    </section>
  );
}

function List({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="flex flex-col gap-1 border-t border-line-soft pt-3">
      <h3 className="text-xs font-semibold text-text">{`${title} (${lines.length})`}</h3>
      <ul className="flex flex-col gap-1 text-sm text-text">
        {lines.map((line, index) => (
          <li key={index} className="break-words">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

function originalFee({ feeInr, originalFeeInr }: CourseDetail["modes"][number]): string {
  if (originalFeeInr === null) return "";
  const price = formatRupees(originalFeeInr);
  if (feeInr === null || originalFeeInr <= feeInr) return price;
  return TEXT.percentOff(price, Math.round((1 - feeInr / originalFeeInr) * 100));
}

function Basics({ course }: { course: CourseDetail }) {
  const rows: Row[] = [
    [FORM.name, course.name],
    [FORM.category, course.category && COURSE_CATEGORY_LABELS[course.category]],
    [FORM.mode, toModeNames(course.modes)],
    [FORM.duration, course.durationLabel],
    [FORM.language, course.language && COURSE_LANGUAGE_LABELS[course.language]],
    [FORM.studentType, course.studentType && STUDENT_TYPE_LABELS[course.studentType]],
    [FORM.targetYears, course.targetYears.join(", ")],
  ];
  return (
    <Section courseId={course.id} step={1}>
      <Rows rows={rows} />
      {course.thumbnail && (
        <Image
          src={course.thumbnail.url}
          alt={FORM.thumbnail}
          width={240}
          height={135}
          className="rounded-lg border border-line-soft object-cover"
        />
      )}
    </Section>
  );
}

function Pricing({ course }: { course: CourseDetail }) {
  const fees = course.modes.flatMap((row): Row[] => {
    const name = COURSE_MODE_LABELS[row.mode];
    return [
      [FORM.modeFee(name), row.feeInr === null ? "" : formatRupees(row.feeInr)],
      [FORM.modeOriginalFee(name), originalFee(row)],
    ];
  });
  const rows: Row[] = [
    ...fees,
    [FORM.instalments, course.allowInstalments ? TEXT.instalmentsOn : TEXT.off],
    [FORM.feeTba, course.isFeeTba ? TEXT.on : TEXT.off],
    [FORM.checkoutUrl, course.checkoutUrl],
  ];
  return (
    <Section courseId={course.id} step={2}>
      <Rows rows={rows} />
    </Section>
  );
}

function Content({ course }: { course: CourseDetail }) {
  const included = course.features.filter((feature) => feature.isLinked);
  return (
    <Section courseId={course.id} step={3}>
      <Rows
        rows={[
          [FORM.shortDescription, course.shortDescription],
          [FORM.longDescription, course.longDescription],
        ]}
      />
      <List title={ITEMS.modules.title} lines={course.modules.map((row) => row.title)} />
      <List title={ITEMS.features.title} lines={included.map((row) => row.title)} />
    </Section>
  );
}

function Extras({ course }: { course: CourseDetail }) {
  const faqs = course.faqs.filter((faq) => faq.isLinked);
  const { brochure } = course;
  const lectures = course.lectures.map((row) =>
    row.durationSeconds === null ? row.title : `${row.title} · ${formatClock(row.durationSeconds)}`,
  );
  return (
    <Section courseId={course.id} step={4}>
      <List title={ITEMS.lectures.title} lines={lectures} />
      <List title={ITEMS.faqs.title} lines={faqs.map((row) => row.question)} />
      <Rows
        rows={[
          [FORM.brochure, brochure && `${brochure.name} · ${formatFileSize(brochure.size)}`],
          [FORM.slug, course.slug && `${WEBSITE_COURSE_PATH}${course.slug}`],
          [FORM.pageTitle, course.pageTitle ?? course.name],
        ]}
      />
    </Section>
  );
}

export function CourseSummaryBlocks({ course }: { course: CourseDetail }) {
  return (
    <>
      <Basics course={course} />
      <Pricing course={course} />
      <Content course={course} />
      <Extras course={course} />
    </>
  );
}
