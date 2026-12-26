import { COURSE_ITEM_KINDS } from "@/constants/enum";
import type { z } from "zod";
import { ITEM_SCHEMAS, type ItemInput } from "@/constants/schema-courses";
import { readChoiceParam, readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES } from "@/messages";
import { addItem } from "@/modules/courses/course-items.service";

type Context = { params: Promise<Record<"id" | "kind", string>> };

/** Adds a module, lecture, feature or FAQ to a course. */
export const POST = withHandler(async (request: Request, context: Context) => {
  await requireRouteAdmin();
  const courseId = await readIdParam(context);
  const kind = await readChoiceParam(context, "kind", COURSE_ITEM_KINDS);
  const input = await readJsonBody(request, ITEM_SCHEMAS[kind] as z.ZodType<ItemInput>);
  await addItem(courseId, kind, input);
  return ok(null, COURSE_RESPONSES.added);
});
