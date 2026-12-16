import { createAppwriteRest } from "./appwrite-rest.js";
import { postIntaSendJson } from "./intasend-request.js";

const PLANS = {
  TENANT_UNLOCK: { amount: 50, narrative: "Tenant Contact Unlock (30 Days)" },
  HOST_FEATURED_REEL: { amount: 1000, narrative: "Host Featured Reel (30 Days)" },
};
const FUNCTION_VERSION = "2026-11-26-native-https-v3";

function normalizeKenyanPhone(phone) {
  const cleaned = String(phone).replace(/\s+/g, "").replace(/^\+/, "");
  if (cleaned.startsWith("07") || cleaned.startsWith("01")) {
    return "254" + cleaned.slice(1);
  }
  return cleaned;
}

function actualError(err) {
  const message = err instanceof Error ? err.message : String(err);
  const cause = err?.cause;
  if (!cause) return message;
  const causeMessage = cause instanceof Error ? cause.message : String(cause);
  const causeCode = cause?.code ? ` (${cause.code})` : "";
  return `${message}: ${causeMessage}${causeCode}`;
}

export default async ({ req, res, log, error }) => {
  let step = "reading the request";
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { planType, phoneNumber } = body || {};
    // Only trust the signed-in user Appwrite attaches, never a userId sent by the browser.
    const userId = req.headers["x-appwrite-user-id"];

    if (!userId || !planType || !phoneNumber || !PLANS[planType]) {
      return res.json(
        {
          success: false,
          message: "Invalid userId, planType, or phoneNumber.",
          functionVersion: FUNCTION_VERSION,
        },
        400,
      );
    }

    const formattedPhone = normalizeKenyanPhone(phoneNumber);
    if (!/^254(7|1)\d{8}$/.test(formattedPhone)) {
      return res.json(
        { success: false, message: "Enter a valid Kenyan M-Pesa number (e.g. 0712345678)." },
        400,
      );
    }

    const plan = PLANS[planType];
    const apiRef = `SUB_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const databaseId = process.env.APPWRITE_DATABASE_ID;
    const paymentsTableId = process.env.APPWRITE_PAYMENTS_ID || "payments";
    const profilesTableId = process.env.APPWRITE_PROFILES_ID || "6b00f6970007887a4506";

    if (!databaseId || !process.env.APPWRITE_API_KEY) {
      error("Missing APPWRITE_DATABASE_ID or APPWRITE_API_KEY.");
      return res.json(
        { success: false, message: "Missing APPWRITE_DATABASE_ID or APPWRITE_API_KEY." },
        500,
      );
    }
    if (!process.env.INTASEND_SECRET_KEY || !process.env.INTASEND_PUBLISHABLE_KEY) {
      error("Missing INTASEND_SECRET_KEY or INTASEND_PUBLISHABLE_KEY.");
      return res.json(
        { success: false, message: "Missing INTASEND_SECRET_KEY or INTASEND_PUBLISHABLE_KEY." },
        500,
      );
    }

            const databases = createAppwriteRest({
      endpoint: process.env.APPWRITE_ENDPOINT || process.env.APPWRITE_FUNCTION_API_ENDPOINT,
      projectId: process.env.APPWRITE_PROJECT_ID || process.env.APPWRITE_FUNCTION_PROJECT_ID,
      apiKey: process.env.APPWRITE_API_KEY,
    });
    
    
    const profileList = await databases.listDocuments(databaseId, profilesTableId, [
      { method: "equal", attribute: "user_id", values: [userId] },
      { method: "limit", values: [1] },
    ]);
    const expectedRole = planType === "TENANT_UNLOCK" ? "tenant" : "host";
    if (profileList.documents[0]?.Role !== expectedRole) {
      return res.json(
        { success: false, message: `A ${expectedRole} account is required for this payment plan.` },
        403,
      );
    }

    step = "saving the payment record";
    const paymentDoc = await databases.createDocument(databaseId, paymentsTableId, {
      user_id: userId,
      plan_type: planType,
      amount: plan.amount,
      phone_number: formattedPhone,
      api_ref: apiRef,
      status: "PENDING",
    });

    const intasendUrl =
      process.env.INTASEND_STK_URL || "https://payment.intasend.com/api/v1/payment/mpesa-stk-push/";
    step = "contacting IntaSend";
    const intasendRes = await postIntaSendJson(intasendUrl, process.env.INTASEND_SECRET_KEY, {
      public_key: process.env.INTASEND_PUBLISHABLE_KEY,
      amount: plan.amount,
      phone_number: formattedPhone,
      api_ref: apiRef,
      narrative: plan.narrative,
    });

    const intasendData = intasendRes.data;

    if (!intasendRes.ok) {
      const detail =
        intasendData?.message ||
        intasendData?.detail ||
        intasendData?.errors
          ?.map((item) => item.detail)
          .filter(Boolean)
          .join("; ") ||
        intasendRes.text ||
        "Unknown provider error";
      error(`IntaSend error (${intasendRes.status}): ${detail}`);
      await databases.updateDocument(databaseId, paymentsTableId, paymentDoc.$id, {
        status: "FAILED",
      });
      return res.json(
        {
          success: false,
          message: `IntaSend rejected the M-Pesa prompt: ${detail}`,
          code: intasendRes.status,
        },
        502,
      );
    }

    if (!intasendData || typeof intasendData !== "object") {
      throw new Error(
        "IntaSend returned an unreadable success response; payment remains pending confirmation.",
      );
    }

    log(`STK push sent for ${apiRef}`);
    return res.json({
      success: true,
      functionVersion: FUNCTION_VERSION,
      paymentDocumentId: paymentDoc.$id,
      apiRef,
    });
  } catch (err) {
    const message = actualError(err);
    error(err instanceof Error && err.stack ? err.stack : message);
    return res.json(
      {
        success: false,
        message: `Payment function error while ${step}: ${message}`,
        code: typeof err?.code === "number" ? err.code : 500,
        functionVersion: FUNCTION_VERSION,
      },
      500,
    );
  }
};
