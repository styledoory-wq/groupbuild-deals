export function hasConfirmedPushSend(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const body = value as { success?: unknown; results?: unknown };
  return body.success === true && Array.isArray(body.results) &&
    body.results.some((r: unknown) => !!r && typeof r === "object" &&
      (r as { status?: unknown }).status === "sent");
}
