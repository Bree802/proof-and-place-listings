export type SaveStep = "upload to storage" | "insert into the database";

export function describeSaveError(error: unknown, step: SaveStep, bytes: number): string {
  const fields = typeof error === "object" && error !== null
    ? error as { name?: unknown; message?: unknown; code?: unknown; statusCode?: unknown }
    : {};
  const text = (value: unknown, fallback: string) =>
    typeof value === "string" || typeof value === "number" ? String(value) : fallback;
  return [
    `Failed step: ${step}`,
    `Error name: ${text(fields.name, "Not provided")}`,
    `Message: ${text(fields.message, typeof error === "string" ? error : "Not provided")}`,
    `Error code: ${text(fields.code ?? fields.statusCode, "Not provided")}`,
    `Video file size: ${bytes.toLocaleString("en-US")} bytes (${(bytes / (1024 * 1024)).toFixed(2)} MB)`,
  ].join("\n");
}