import {
  LISTING_API_FUNCTION_ID,
  appwriteFunctions,
} from "@/integrations/appwrite/client";

type FunctionReply<T> = {
  data: T;
};

export async function callListingApi<T>(payload: Record<string, unknown>): Promise<T> {
  const execution = await appwriteFunctions.createExecution(
    LISTING_API_FUNCTION_ID,
    JSON.stringify(payload),
    false,
    "/",
    "POST",
  );
  const responseBody = execution.responseBody;
  let response: unknown;
  try {
    response = JSON.parse(responseBody);
  } catch {
    throw new Error(
      `Appwrite listing function returned an invalid response (HTTP ${execution.responseStatusCode}).`,
    );
  }

  if (execution.responseStatusCode < 200 || execution.responseStatusCode >= 300) {
    const message =
      typeof response === "object" &&
      response !== null &&
      "error" in response &&
      typeof response.error === "string"
        ? response.error
        : `Appwrite listing function failed with HTTP ${execution.responseStatusCode}.`;
    throw new Error(message);
  }

  if (
    typeof response !== "object" ||
    response === null ||
    !("data" in response)
  ) {
    throw new Error("Appwrite listing function returned an incomplete response.");
  }

  return (response as FunctionReply<T>).data;
}
