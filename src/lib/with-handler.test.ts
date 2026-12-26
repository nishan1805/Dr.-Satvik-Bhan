import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ERROR_CODES } from "@/constants";
import { GENERIC_MESSAGES } from "@/messages";
import { readJsonBody } from "./request";
import { ok } from "./response";
import { withHandler } from "./with-handler";

const schema = z.object({ name: z.string().min(1, "Name is required.") });
const handler = withHandler(async (request) => ok(await readJsonBody(request, schema), "Saved."));

const post = (body: unknown) =>
  handler(
    new Request("http://test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

describe("response envelope", () => {
  it("carries a message and the data on success", async () => {
    const response = await post({ name: "A" });
    await expect(response.json()).resolves.toEqual({
      ok: true,
      message: "Saved.",
      data: { name: "A" },
    });
  });

  it("carries a message and the field errors for invalid input", async () => {
    const response = await post({ name: "" });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      message: "Name is required.",
      error: { code: ERROR_CODES.validation, fields: { name: "Name is required." } },
    });
  });

  it("hides the details of an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken = withHandler(() => {
      throw new Error("database password is wrong");
    });
    const response = await broken(new Request("http://test/api"));
    await expect(response.json()).resolves.toEqual({
      ok: false,
      message: GENERIC_MESSAGES.internalError,
      error: { code: ERROR_CODES.internal },
    });
  });
});
