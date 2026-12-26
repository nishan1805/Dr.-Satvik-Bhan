import { healthResponseSchema, type HealthResponse } from "@/constants/schema";
import { HEALTHY_STATUS } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { AppError } from "@/lib/errors";
import { HEALTH_MESSAGES } from "@/messages";
import { readProbeTime } from "./health.repository";

/** Builds and validates the health response before it leaves the service. */
export function getHealth(): HealthResponse {
  const result = healthResponseSchema.safeParse({
    status: HEALTHY_STATUS,
    time: readProbeTime(),
  });
  if (!result.success) {
    throw new AppError(ERROR_CODES.internal, HEALTH_MESSAGES.invalidResponse, HTTP_STATUS.internal);
  }
  return result.data;
}
