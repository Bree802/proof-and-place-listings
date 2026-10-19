import { describe, expect, it } from "vitest";
import { describeSaveError } from "@/lib/save-error";

describe("Save failure diagnostics", () => {
  it("preserves storage error details and exact video bytes", () => {
    const result = describeSaveError({ name: "StorageApiError", message: "Object too large", statusCode: "413" }, "upload to storage", 1048576);
    expect(result).toContain("Failed step: upload to storage");
    expect(result).toContain("Error name: StorageApiError");
    expect(result).toContain("Message: Object too large");
    expect(result).toContain("Error code: 413");
    expect(result).toContain("1,048,576 bytes (1.00 MB)");
  });
  it("preserves database codes even when no error name is supplied", () => {
    const result = describeSaveError({ message: "new row violates row-level security policy", code: "42501" }, "insert into the database", 42);
    expect(result).toContain("Failed step: insert into the database");
    expect(result).toContain("Error code: 42501");
    expect(result).toContain("Error name: Not provided");
  });
  it("handles thrown errors without inventing a connection diagnosis", () => {
    const result = describeSaveError(new TypeError("Failed to fetch"), "upload to storage", 123);
    expect(result).toContain("Error name: TypeError");
    expect(result).toContain("Message: Failed to fetch");
    expect(result).toContain("Error code: Not provided");
  });
});