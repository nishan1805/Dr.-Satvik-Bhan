import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { LEAD_RESPONSES } from "@/messages";
import { addNote } from "@/modules/leads/leads.service";
import { leadNoteSchema } from "@/constants/schema";

type Context = { params: Promise<{ id: string }> };

/** Adds an internal note to a lead. */
export const POST = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  const { body } = await readJsonBody(request, leadNoteSchema);
  await addNote(id, body, admin.id);
  return ok(null, LEAD_RESPONSES.noteAdded);
});
