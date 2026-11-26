import { Buffer } from "node:buffer";
import { request } from "node:https";

const MAX_RESPONSE_BYTES = 1_000_000;
const INTASEND_HOSTS = new Set(["payment.intasend.com", "sandbox.intasend.com"]);
const STK_PATH = "/api/v1/payment/mpesa-stk-push/";

/**
 * Use Node's HTTPS client directly. node-appwrite@14 installs a global fetch
 * dispatcher that is incompatible with newer Appwrite Node runtimes.
 */
export function postIntaSendJson(urlValue, secretKey, payload) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlValue);
    if (
      url.protocol !== "https:" ||
      !INTASEND_HOSTS.has(url.hostname) ||
      url.pathname !== STK_PATH
    ) {
      reject(new Error("INTASEND_STK_URL must be IntaSend's HTTPS M-Pesa STK Push endpoint."));
      return;
    }

    const body = JSON.stringify(payload);
    const outgoing = request(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          Authorization: `Bearer ${secretKey}`,
        },
      },
      (incoming) => {
        const chunks = [];
        let size = 0;
        incoming.on("data", (chunk) => {
          size += chunk.length;
          if (size > MAX_RESPONSE_BYTES) {
            outgoing.destroy(new Error("IntaSend returned an oversized response."));
            return;
          }
          chunks.push(chunk);
        });
        incoming.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let data = null;
          try {
            data = JSON.parse(text);
          } catch {
            // Preserve the provider's text for diagnostics instead of hiding it.
          }
          const status = incoming.statusCode || 0;
          resolve({ status, ok: status >= 200 && status < 300, data, text });
        });
      },
    );

    outgoing.setTimeout(30_000, () => {
      outgoing.destroy(new Error("IntaSend request timed out after 30 seconds."));
    });
    outgoing.on("error", reject);
    outgoing.write(body);
    outgoing.end();
  });
}
