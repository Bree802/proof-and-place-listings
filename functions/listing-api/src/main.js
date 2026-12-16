import { createAppwriteRest } from "./appwrite-rest.js";import { postIntaSendJson } from "./intasend-request.js";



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

async function handleMpesaStk({ req, res, log, error }) {
  let step = "reading the request";
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { planType, phoneNumber } = body || {};
    const userId = req.headers?.["x-appwrite-user-id"];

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
      return res.json(
        { success: false, message: "Missing APPWRITE_DATABASE_ID or APPWRITE_API_KEY." },
        500,
      );
    }
    if (!process.env.INTASEND_SECRET_KEY || !process.env.INTASEND_PUBLISHABLE_KEY) {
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
      process.env.INTASEND_STK_URL || "https://payment." + "intasend.com/api/v1/payment/mpesa-stk-push/";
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
}


const COLLECTIONS = {
  listings: process.env.APPWRITE_LISTINGS_ID || "listings",
  reports: process.env.APPWRITE_REPORTS_ID || "reports",
  refunds: process.env.APPWRITE_REFUND_REQUESTS_ID || "refund_requests",
  roles: process.env.APPWRITE_USER_ROLES_ID || "user_roles",
  profiles: process.env.APPWRITE_PROFILES_ID || "6b00f6970007887a4506",
};
const VALID_REPORT_REASONS = ["viewing_fee", "payment_before_viewing", "units_not_updated"];
const REFUNDABLE_REASONS = [
  "contact_unlock_not_received",
  "featured_listing_not_received",
];
const PAGE_SIZE = 100;
const MAX_DOCUMENTS = 10_000;

function jsonBody(req) {
  if (typeof req.body === "string") return JSON.parse(req.body);
  return req.body || {};
}

function userIdFrom(req) {
  const userId = req.headers?.["x-appwrite-user-id"];
  return typeof userId === "string" && userId ? userId : null;
}

function isPublicListing(listing) {
  return (
    Number.isInteger(listing.available_units) &&
    listing.available_units > 0 &&
    listing.review_required !== true &&
    listing.verified_fake !== true
  );
}

function filePermissions(userId, publicRead) {
  return [
    `read("user:${userId}")`,
    `update("user:${userId}")`,
    `delete("user:${userId}")`,
    ...(publicRead ? ['read("any")'] : []),
  ];
}

function validUnits(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 2_147_483_647;
}

function validPhone(value) {
  return typeof value === "string" && /^\+?[0-9]{9,14}$/.test(value);
}

function assertListingInput(input, userId) {
  if (!input || typeof input !== "object") throw new Error("Listing details are required.");
  if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 120) {
    throw new Error("Enter a listing title of 1 to 120 characters.");
  }
  if (typeof input.area !== "string" || !input.area.trim() || input.area.trim().length > 120) {
    throw new Error("Enter a listing area of 1 to 120 characters.");
  }
  if (!["house", "shop"].includes(input.type)) throw new Error("Choose a valid listing type.");
  if (!Number.isSafeInteger(input.rent_ksh) || input.rent_ksh < 0) {
    throw new Error("Enter a valid whole-number rent.");
  }
  if (!Number.isSafeInteger(input.deposit_ksh) || input.deposit_ksh < 0) {
    throw new Error("Enter a valid whole-number deposit.");
  }
  if (typeof input.amenities !== "string" || input.amenities.length > 1000) {
    throw new Error("Amenities must be 1,000 characters or fewer.");
  }
  if (!validPhone(input.phone)) throw new Error("Enter a valid primary contact phone.");
  if (input.secondary_phone !== null && !validPhone(input.secondary_phone)) {
    throw new Error("Enter a valid second contact phone, or leave it empty.");
  }
  if (
    typeof input.video_path !== "string" ||
    !/^[A-Za-z0-9._-]{1,36}$/.test(input.video_path)
  ) {
    throw new Error("The uploaded proof video is invalid.");
  }
  if (!validUnits(input.available_units)) {
    throw new Error("Available units must be a whole number of 0 or more.");
  }
  if (
    !Number.isFinite(input.latitude) ||
    input.latitude < -90 ||
    input.latitude > 90 ||
    !Number.isFinite(input.longitude) ||
    input.longitude < -180 ||
    input.longitude > 180 ||
    !Number.isFinite(input.accuracy_m) ||
    input.accuracy_m < 0 ||
    input.accuracy_m > 50
  ) {
    throw new Error("The proof video GPS location is invalid.");
  }
  if (typeof input.capture_code !== "string" || !/^[0-9]{4}$/.test(input.capture_code)) {
    throw new Error("The proof video capture code is invalid.");
  }
  if (typeof input.owner_id === "string" && input.owner_id !== userId) {
    throw new Error("Listing ownership must match the signed-in account.");
  }
}

function listingData(input, userId, profile) {
  const now = new Date().toISOString();
  return {
    title: input.title.trim(),
    owner_id: userId,
    available_units: input.available_units,
    area: input.area.trim().toLocaleLowerCase().replace(/\s+/g, " "),
    type: input.type,
    rent_ksh: input.rent_ksh,
    deposit_ksh: input.deposit_ksh,
    amenities: input.amenities.trim(),
    phone: input.phone,
    ...(input.secondary_phone ? { secondary_phone: input.secondary_phone } : {}),
    video_path: input.video_path,
    latitude: input.latitude,
    longitude: input.longitude,
    accuracy_m: input.accuracy_m,
    capture_code: input.capture_code,
    created_at: now,
    availability_updated_at: now,
    review_required: false,
    verified_fake: false,
    ...(typeof profile.featured_reel_expires_at === "string" &&
    Date.parse(profile.featured_reel_expires_at) > Date.now()
      ? { featured_until: profile.featured_reel_expires_at }
      : {}),
  };
}

async function listAll(databases, databaseId, collectionId, filters = []) {
  const documents = [];
  for (let offset = 0; offset < MAX_DOCUMENTS; offset += PAGE_SIZE) {
    const page = await databases.listDocuments(databaseId, collectionId, [
      ...filters,
      { method: "limit", values: [PAGE_SIZE] },
      { method: "offset", values: [offset] },
    ]);
    documents.push(...page.documents);
    if (page.documents.length < PAGE_SIZE) return documents;
  }
  throw new Error("The Appwrite result exceeds the 10,000-document safety limit.");
}

async function isAdmin(databases, databaseId, userId) {
  const roles = await databases.listDocuments(databaseId, COLLECTIONS.roles, [
    { method: "equal", attribute: "user_id", values: [userId] },
    { method: "equal", attribute: "role", values: ["admin"] },
    { method: "limit", values: [1] },
  ]);
  return roles.documents.length > 0;
}

async function requireHostProfile(databases, databaseId, userId) {
  const profiles = await databases.listDocuments(databaseId, COLLECTIONS.profiles, [
    { method: "equal", attribute: "user_id", values: [userId] },
    { method: "limit", values: [1] },
  ]);
  if (profiles.documents[0]?.Role !== "host") {
    throw new Error("Choose a host account before creating a listing.");
  }
  return profiles.documents[0];
}

async function hasContactUnlock(databases, databaseId, userId) {
  if (!userId) return false;
  const profiles = await databases.listDocuments(databaseId, COLLECTIONS.profiles, [
    { method: "equal", attribute: "user_id", values: [userId] },
    { method: "limit", values: [1] },
  ]);
  const expiry = profiles.documents[0]?.contact_unlock_expires_at;
  return typeof expiry === "string" && Date.parse(expiry) > Date.now();
}

async function publicListings(databases, databaseId, userId) {
  const documents = await listAll(databases, databaseId, COLLECTIONS.listings, [
    { method: "greaterThan", attribute: "available_units", values: [0] },
    { method: "equal", attribute: "review_required", values: [false] },
    { method: "equal", attribute: "verified_fake", values: [false] },
    { method: "orderDesc", attribute: "created_at" },
  ]);
  const unlocked = await hasContactUnlock(databases, databaseId, userId);
  return documents.filter(isPublicListing).map((listing) => ({
    ...listing,
    ...(unlocked ? {} : { phone: null, secondary_phone: null }),
  }));
}

async function areaAlerts(databases, databaseId, body) {
  if (!Array.isArray(body.areas) || !body.areas.length || body.areas.length > 50) {
    throw new Error("Choose one or more areas to check for alerts.");
  }
  const areas = body.areas
    .filter((area) => typeof area === "string")
    .map((area) => area.trim().toLocaleLowerCase().replace(/\s+/g, " "))
    .filter(Boolean);
  if (!areas.length) return [];
  const since = Date.parse(body.since);
  if (!Number.isFinite(since)) throw new Error("The alert start time is invalid.");

  const documents = await listAll(databases, databaseId, COLLECTIONS.listings, [
    { method: "equal", attribute: "area", values: areas },
    { method: "equal", attribute: "type", values: ["house"] },
    { method: "greaterThan", attribute: "available_units", values: [0] },
    { method: "equal", attribute: "review_required", values: [false] },
    { method: "equal", attribute: "verified_fake", values: [false] },
    { method: "greaterThan", attribute: "created_at", values: [new Date(since).toISOString()] },
    { method: "orderDesc", attribute: "created_at" },
  ]);
  return documents.filter(isPublicListing).map((listing) => ({
    ...listing,
    phone: null,
    secondary_phone: null,
  }));
}

async function managementData(databases, databaseId, userId) {
  const admin = await isAdmin(databases, databaseId, userId);
  const listingFilters = admin
    ? [{ method: "orderDesc", attribute: "created_at" }]
    : [
        { method: "equal", attribute: "owner_id", values: [userId] },
        { method: "orderDesc", attribute: "created_at" },
      ];
  const listings = await listAll(
    databases,
    databaseId,
    COLLECTIONS.listings,
    listingFilters,
  );
  const reports = admin
    ? await listAll(databases, databaseId, COLLECTIONS.reports, [
        { method: "orderDesc", attribute: "created_at" },
      ])
    : [];
  const refunds = admin
    ? await listAll(databases, databaseId, COLLECTIONS.refunds, [
        { method: "orderDesc", attribute: "created_at" },
      ])
    : [];
  return { admin, userId, listings, reports, refunds };
}

async function createListing(databases, databaseId, bucketId, userId, input) {
  assertListingInput(input, userId);
  const profile = await requireHostProfile(databases, databaseId, userId);
  const file = await databases.getFile(bucketId, input.video_path);
  const ownerRead = `read("user:${userId}")`;
  if (!file.$permissions?.includes(ownerRead)) {
    throw new Error("The proof video must be uploaded to the signed-in host's account.");
  }
  if (file.$permissions.includes('read("any")')) {
    throw new Error("The proof video must be private until its listing is saved.");
  }

  const data = listingData(input, userId, profile);
  const created = await databases.createDocument(
    databaseId,
    COLLECTIONS.listings,
    data,
    [`read("user:${userId}")`, `update("user:${userId}")`, `delete("user:${userId}")`],
  );
  try {
    await databases.updateFilePermissions(
      bucketId,
      input.video_path,
      filePermissions(userId, isPublicListing(data)),
    );
  } catch (error) {
    try {
      await databases.deleteDocument(databaseId, COLLECTIONS.listings, created.$id);
    } catch (cleanupError) {
      throw new Error(
        `Listing visibility could not be configured: ${error.message}. Listing cleanup also failed: ${cleanupError.message}`,
      );
    }
    throw error;
  }
  return { id: created.$id };
}

async function updateUnits(databases, databaseId, bucketId, userId, body) {
  if (typeof body.id !== "string" || !validUnits(body.units)) {
    throw new Error("Choose a listing and enter a whole number of available units.");
  }
  const listing = await databases.getDocument(databaseId, COLLECTIONS.listings, body.id);
  if (listing.owner_id !== userId) throw new Error("You can only update your own listings.");
  const next = { ...listing, available_units: body.units };
  const publicAfter = isPublicListing(next);

  if (!publicAfter && listing.video_path) {
    await databases.updateFilePermissions(
      bucketId,
      listing.video_path,
      filePermissions(userId, false),
    );
  }
  await databases.updateDocument(databaseId, COLLECTIONS.listings, body.id, {
    available_units: body.units,
    availability_updated_at: new Date().toISOString(),
  });
  if (publicAfter && listing.video_path) {
    await databases.updateFilePermissions(
      bucketId,
      listing.video_path,
      filePermissions(userId, true),
    );
  }
  return { saved: true };
}

async function createReport(databases, databaseId, bucketId, body) {
  if (typeof body.listing_id !== "string" || !VALID_REPORT_REASONS.includes(body.reason)) {
    throw new Error("Choose a valid listing and report reason.");
  }
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 500) : "";
  const listing = await databases.getDocument(databaseId, COLLECTIONS.listings, body.listing_id);
  if (!isPublicListing(listing)) throw new Error("This listing is not available for new reports.");

  if (listing.video_path) {
    await databases.updateFilePermissions(
      bucketId,
      listing.video_path,
      filePermissions(listing.owner_id, false),
    );
  }
  await databases.updateDocument(databaseId, COLLECTIONS.listings, body.listing_id, {
    review_required: true,
  });
  await databases.createDocument(databaseId, COLLECTIONS.reports, {
    listing_id: body.listing_id,
    reason: body.reason,
    ...(details ? { details } : {}),
    status: "pending",
    created_at: new Date().toISOString(),
  });
  return { saved: true };
}

async function createRefundRequest(databases, databaseId, body) {
  if (
    typeof body.listing_id !== "string" ||
    !REFUNDABLE_REASONS.includes(body.reason) ||
    !validPhone(body.contact_phone) ||
    typeof body.payment_reference !== "string" ||
    !body.payment_reference.trim() ||
    body.payment_reference.trim().length > 120
  ) {
    throw new Error("Check the refund request details and try again.");
  }
  const listing = await databases.getDocument(databaseId, COLLECTIONS.listings, body.listing_id);
  if (!listing.$id) throw new Error("The referenced listing could not be found.");
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 500) : "";
  await databases.createDocument(databaseId, COLLECTIONS.refunds, {
    listing_id: body.listing_id,
    reason: body.reason,
    contact_phone: body.contact_phone,
    payment_reference: body.payment_reference.trim(),
    created_at: new Date().toISOString(),
    ...(details ? { details } : {}),
    eligibility_confirmed: false,
  });
  return { saved: true };
}

async function reviewListing(databases, databaseId, bucketId, userId, body) {
  if (
    typeof body.id !== "string" ||
    !["restore", "hide", "fake", "dismiss"].includes(body.decision) ||
    !validUnits(body.units)
  ) {
    throw new Error("Choose a valid listing review action and available-unit count.");
  }
  const listing = await databases.getDocument(databaseId, COLLECTIONS.listings, body.id);
  let report = null;
  if (typeof body.reportId === "string") {
    report = await databases.getDocument(databaseId, COLLECTIONS.reports, body.reportId);
    if (report.listing_id !== listing.$id || report.status !== "pending") {
      throw new Error("This report is no longer pending for the selected listing.");
    }
  }
  if (body.decision === "restore") {
    const pending = await databases.listDocuments(databaseId, COLLECTIONS.reports, [
      { method: "equal", attribute: "listing_id", values: [listing.$id] },
      { method: "equal", attribute: "status", values: ["pending"] },
      { method: "limit", values: [100] },
    ]);
    if (pending.documents.some((item) => item.$id !== report?.$id)) {
      throw new Error("Review all pending reports before restoring this listing.");
    }
  }

  const next = {
    ...listing,
    available_units: body.units,
    review_required: body.decision === "hide",
    verified_fake: body.decision === "fake",
  };
  const publicAfter = isPublicListing(next);
  if (!publicAfter && listing.video_path) {
    await databases.updateFilePermissions(
      bucketId,
      listing.video_path,
      filePermissions(listing.owner_id, false),
    );
  }
  if (report) {
    await databases.updateDocument(databaseId, COLLECTIONS.reports, report.$id, {
      status: ["restore", "dismiss"].includes(body.decision) ? "dismissed" : "upheld",
      reviewed_at: new Date().toISOString(),
      reviewed_by: userId,
    });
  }
  if (body.decision !== "dismiss") {
    await databases.updateDocument(databaseId, COLLECTIONS.listings, listing.$id, {
      available_units: body.units,
      availability_updated_at: new Date().toISOString(),
      review_required: next.review_required,
      verified_fake: next.verified_fake,
    });
  }
  if (publicAfter && listing.video_path) {
    await databases.updateFilePermissions(
      bucketId,
      listing.video_path,
      filePermissions(listing.owner_id, true),
    );
  }
  return { saved: true };
}

async function reviewRefund(databases, databaseId, userId, body) {
  if (
    typeof body.id !== "string" ||
    !["approved", "declined", "paid"].includes(body.status) ||
    typeof body.notes !== "string" ||
    typeof body.eligibilityConfirmed !== "boolean"
  ) {
    throw new Error("Choose a valid refund review action.");
  }
  const request = await databases.getDocument(databaseId, COLLECTIONS.refunds, body.id);
  if (request.status === "paid" || request.status === "declined") {
    throw new Error("This refund request can no longer be changed.");
  }
  if (body.status === "approved") {
    if (request.status !== "pending" || !body.eligibilityConfirmed) {
      throw new Error("Confirm the payment and eligibility before approving this request.");
    }
    if (!REFUNDABLE_REASONS.includes(request.reason)) {
      throw new Error("Only paid services that were not unlocked are refundable.");
    }
  }
  const paymentReference =
    typeof body.paymentReference === "string" ? body.paymentReference.trim() : "";
  if (body.status === "paid") {
    if (request.status !== "approved" || request.eligibility_confirmed !== true) {
      throw new Error("Confirm eligibility and approve the request before recording payment.");
    }
    if (!paymentReference || paymentReference.length > 120) {
      throw new Error("Enter the actual payment reference for the completed refund.");
    }
  }
  if (body.status === "declined" && request.status !== "pending" && request.status !== "approved") {
    throw new Error("Only pending or approved refund requests can be declined.");
  }

  const updates = {
    status: body.status,
    review_notes: body.notes.trim().slice(0, 500),
    reviewed_at: new Date().toISOString(),
    reviewed_by: userId,
    eligibility_confirmed:
      body.status === "approved"
        ? true
        : body.status === "declined"
          ? request.eligibility_confirmed === true
          : request.eligibility_confirmed === true,
  };
  if (body.status === "paid") updates.refund_payment_reference = paymentReference;
  await databases.updateDocument(databaseId, COLLECTIONS.refunds, request.$id, updates);
  return { saved: true };
}

export default async ({ req, res,log,error }) => {
  let step = "reading the request";
  try {
    const body = jsonBody(req);    if (!body?.action && body?.planType) {
      return handleMpesaStk({ req, res, log, error });
    }
    
    const databaseId = process.env.APPWRITE_DATABASE_ID;
    const bucketId = process.env.APPWRITE_VIDEOS_BUCKET_ID || "videos";
    if (!databaseId || !process.env.APPWRITE_API_KEY) {
      throw new Error("Missing APPWRITE_DATABASE_ID or APPWRITE_API_KEY.");
    }
    const databases = createAppwriteRest({
  endpoint: process.env.APPWRITE_ENDPOINT || process.env.APPWRITE_FUNCTION_API_ENDPOINT,
  projectId: process.env.APPWRITE_PROJECT_ID || process.env.APPWRITE_FUNCTION_PROJECT_ID,
  apiKey: process.env.APPWRITE_API_KEY,
});

    const userId = userIdFrom(req);

    let data;
    switch (body.action) {
      case "publicListings":
        step = "loading public listings";
        data = await publicListings(databases, databaseId, userId);
        break;
      case "areaAlerts":
        step = "loading area alerts";
        data = await areaAlerts(databases, databaseId, body);
        break;
      case "createReport":
        step = "saving the private report";
        data = await createReport(databases, databaseId, bucketId, body);
        break;
      case "createRefundRequest":
        step = "saving the private refund request";
        data = await createRefundRequest(databases, databaseId, body);
        break;
      default:
        if (!userId) return res.json({ error: "Sign in with your Appwrite account first." }, 401);
        if (!(await isAdmin(databases, databaseId, userId))) {
          const publicActions = ["managementData", "updateUnits", "createListing"];
          if (!publicActions.includes(body.action)) {
            return res.json({ error: "Administrator access is required." }, 403);
          }
        }
        switch (body.action) {
          case "managementData":
            step = "loading listing management data";
            data = await managementData(databases, databaseId, userId);
            break;
          case "createListing":
            step = "validating and saving the listing";
            data = await createListing(
              databases,
              databaseId,
              bucketId,
              userId,
              body.listing,
            );
            break;
          case "updateUnits":
            step = "updating listing availability";
            data = await updateUnits(databases, databaseId, bucketId, userId, body);
            break;
          case "reviewListing":
            if (!(await isAdmin(databases, databaseId, userId))) {
              return res.json({ error: "Administrator access is required." }, 403);
            }
            step = "reviewing the listing";
            data = await reviewListing(databases, databaseId, bucketId, userId, body);
            break;
          case "reviewRefund":
            if (!(await isAdmin(databases, databaseId, userId))) {
              return res.json({ error: "Administrator access is required." }, 403);
            }
            step = "reviewing the refund request";
            data = await reviewRefund(databases, databaseId, userId, body);
            break;
          default:
            return res.json({ error: "Unknown Appwrite listing action." }, 400);
        }
    }
    return res.json({ data });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : String(caught);
    error(`Listing API failed while ${step}: ${message}`);
    return res.json({ error: `Could not complete the request while ${step}: ${message}` }, 500);
  }
};
