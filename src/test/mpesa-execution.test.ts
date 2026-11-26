import { describe, expect, it } from "vitest";
import { paymentExecutionFailure } from "@/lib/mpesa-execution";

describe("Appwrite payment execution diagnostics", () => {
  it("shows the function's real error message and code", () => {
    expect(
      paymentExecutionFailure({
        responseBody: JSON.stringify({ success: false, message: "Table not found", code: 404 }),
        responseStatusCode: 500,
        errors: "",
      }),
    ).toBe("Table not found (code 404)");
  });

  it("preserves a non-JSON response body", () => {
    expect(
      paymentExecutionFailure({
        responseBody: "Database permission denied",
        responseStatusCode: 500,
        errors: "",
      }),
    ).toBe("Database permission denied (code 500)");
  });

  it("falls back to Appwrite's execution error when the body is empty", () => {
    expect(
      paymentExecutionFailure({
        responseBody: "",
        responseStatusCode: 500,
        errors: "APPWRITE_API_KEY is missing",
      }),
    ).toBe("APPWRITE_API_KEY is missing (code 500)");
  });

  it("shows the deployed function version and failing stage", () => {
    expect(
      paymentExecutionFailure({
        responseBody: JSON.stringify({
          success: false,
          message: "Payment function error while contacting IntaSend: fetch failed",
          code: 500,
          functionVersion: "2026-11-26-native-https-v3",
        }),
        responseStatusCode: 500,
        errors: "",
      }),
    ).toBe(
      "Payment function error while contacting IntaSend: fetch failed (code 500) [function 2026-11-26-native-https-v3]",
    );
  });

  it("accepts a successful execution without raising an error", () => {
    expect(
      paymentExecutionFailure({
        responseBody: JSON.stringify({ success: true, apiRef: "SUB_TEST" }),
        responseStatusCode: 200,
        errors: "",
      }),
    ).toBeNull();
  });
});
