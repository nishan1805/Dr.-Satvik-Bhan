import { COURSE_ITEM_KINDS } from "@/constants/enum";
import type { z } from "zod";
import { ITEM_SCHEMAS, itemLinkSchema, type ItemInput } from "@/constants/schema-courses";
import { readChoiceParam, readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES } from "@/messages";
import { removeItem, setItemLinked, updateItem } from "@/modules/courses/course-items.service";

type Context = { params: Promise<Record<"id" | "kind" | "itemId", string>> };

const readItem = async (context: Context) => ({
  courseId: await readIdParam(context),
  kind: await readChoiceParam(context, "kind", COURSE_ITEM_KINDS),
  itemId: await readIdParam(context, "itemId"),
});

/** Edits an item; a feature or FAQ changes for every course that has it. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  await requireRouteAdmin();
  const { courseId, kind, itemId } = await readItem(context);
  const input = await readJsonBody(request, ITEM_SCHEMAS[kind] as z.ZodType<ItemInput>);
  await updateItem(courseId, kind, itemId, input);
  return ok(null, COURSE_RESPONSES.updated);
});

/** Ticks or unticks a shared feature or FAQ on this course. */
export const PUT = withHandler(async (request: Request, context: Context) => {
  await requireRouteAdmin();
  const { courseId, kind, itemId } = await readItem(context);
  const { isLinked } = await readJsonBody(request, itemLinkSchema);
  await setItemLinked(courseId, kind, itemId, isLinked);
  return ok(null, isLinked ? COURSE_RESPONSES.linked : COURSE_RESPONSES.unlinked);
});

/** Deletes an item. */
export const DELETE = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  const { courseId, kind, itemId } = await readItem(context);
  await removeItem(courseId, kind, itemId);
  return ok(null, COURSE_RESPONSES.removed);
});
