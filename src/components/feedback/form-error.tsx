import { UI_MESSAGES } from "@/messages";
import { Alert } from "./alert";

/** The server's message above a form. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <Alert tone="error" title={UI_MESSAGES.errorTitle} body={message} />;
}
