import { createAppwriteRest } from "./appwrite-rest.js";

function actualError(err) {
  const message = err instanceof Error ? err.message : String(err);
  const cause = err?.cause;
  if (!cause) return message;
  const causeMessage = cause instanceof Error ? cause.message : String(cause);
  const causeCode = cause?.code ? ` (${cause.code})` : "";
  return `${message}: ${causeMessage}${causeCode}`;
}

export default async ({ req, res, log, error }) => {
  try {
    const payload = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (!payload || !payload.api_ref) {
      return res.json({ success: false, message: "Invalid webhook payload" }, 400);
    }

    // Fail closed: without a configured challenge, nobody can mark payments complete.
    if (
      !process.env.INTASEND_WEBHOOK_CHALLENGE ||
      payload.challenge !== process.env.INTASEND_WEBHOOK_CHALLENGE
    ) {
      error(`Invalid challenge for ${payload.api_ref}`);
      return res.json({ success: false, message: "Unauthorized webhook" }, 401);
    }

    const databaseId = process.env.APPWRITE_DATABASE_ID;
    const profilesTableId = process.env.APPWRITE_PROFILES_ID || "6b00f6970007887a4506";
    const paymentsTableId = process.env.APPWRITE_PAYMENTS_ID || "payments";
    const listingsTableId = process.env.APPWRITE_LISTINGS_ID || "listings";

    if (!databaseId || !process.env.APPWRITE_API_KEY) {
      error("Missing APPWRITE_DATABASE_ID or APPWRITE_API_KEY.");
      return res.json(
        { success: false, message: "Missing APPWRITE_DATABASE_ID or APPWRITE_API_KEY." },
        500,
      );
    }

    const databases = createAppwriteRest({
      endpoint: process.env.APPWRITE_FUNCTION_API_ENDPOINT,
      projectId: process.env.APPWRITE_FUNCTION_PROJECT_ID,
      apiKey: process.env.APPWRITE_API_KEY,
    });
    const paymentList = await databases.listDocuments(databaseId, paymentsTableId, [
      { method: "equal", attribute: "api_ref", values: [payload.api_ref] },
      { method: "limit", values: [1] },
    ]);

    if (paymentList.documents.length === 0) {
      error(`No payment found for api_ref: ${payload.api_ref}`);
      return res.json({ success: false, message: "Payment record not found" }, 404);
    }

    const paymentDoc = paymentList.documents[0];

    if (paymentDoc.status === "COMPLETE") {
      return res.json({ success: true, message: "Already processed" });
    }

    if (payload.state === "COMPLETE") {
      await databases.updateDocument(databaseId, paymentsTableId, paymentDoc.$id, {
        status: "COMPLETE",
        mpesa_reference: payload.mpesa_reference || payload.invoice_id || "",
      });

      const profileList = await databases.listDocuments(databaseId, profilesTableId, [
        { method: "equal", attribute: "user_id", values: [paymentDoc.user_id] },
        { method: "limit", values: [1] },
      ]);

      if (profileList.documents.length > 0) {
        const profileDoc = profileList.documents[0];
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        const newExpiry = new Date(Date.now() + thirtyDaysMs).toISOString();

        const updateData =
          paymentDoc.plan_type === "TENANT_UNLOCK"
            ? { contact_unlock_expires_at: newExpiry }
            : { featured_reel_expires_at: newExpiry };

        await databases.updateDocument(databaseId, profilesTableId, profileDoc.$id, updateData);
        if (paymentDoc.plan_type === "HOST_FEATURED_REEL") {
          for (let offset = 0; ; offset += 100) {
            const listings = await databases.listDocuments(databaseId, listingsTableId, [
              { method: "equal", attribute: "owner_id", values: [paymentDoc.user_id] },
              { method: "limit", values: [100] },
              { method: "offset", values: [offset] },
            ]);
            for (const listing of listings.documents) {
              await databases.updateDocument(databaseId, listingsTableId, listing.$id, {
                featured_until: newExpiry,
              });
            }
            if (listings.documents.length < 100) break;
          }
        }
        log(`Updated profile ${profileDoc.$id} for ${paymentDoc.plan_type} until ${newExpiry}`);
      }
    } else if (payload.state === "FAILED") {
      await databases.updateDocument(databaseId, paymentsTableId, paymentDoc.$id, {
        status: "FAILED",
      });
    }

    return res.json({ success: true });
  } catch (err) {
    const message = actualError(err);
    error(err instanceof Error && err.stack ? err.stack : message);
    return res.json(
      {
        success: false,
        message: `Webhook processing error: ${message}`,
        code: typeof err?.code === "number" ? err.code : 500,
      },
      500,
    );
  }
};
