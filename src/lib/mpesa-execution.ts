export type PaymentExecutionResponse = {
  responseBody: string;
  responseStatusCode: number;
  errors: string;
};

type PaymentExecutionResult = {
  success?: boolean;
  message?: string;
  code?: string | number;
  functionVersion?: string;
};

/** Preserve the function's actual failure instead of replacing it with a generic error. */
export function paymentExecutionFailure(execution: PaymentExecutionResponse): string | null {
  let result: PaymentExecutionResult | null = null;
  try {
    result = JSON.parse(execution.responseBody) as PaymentExecutionResult;
  } catch {
    // A plain-text provider response is still more useful than hiding it.
  }

  if (result?.success) return null;

  const code = result?.code ?? execution.responseStatusCode;
  const detail =
    result?.message || execution.responseBody.trim() || execution.errors.trim() || "Payment failed";
  const version = result?.functionVersion ? ` [function ${result.functionVersion}]` : "";
  return `${detail}${code ? ` (code ${code})` : ""}${version}`;
}
