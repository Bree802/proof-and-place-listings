import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { unitsSchema } from "@/lib/availability";
import { z } from "zod";

export const managementData = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError) throw new Error(roleError.message);
  let query = context.supabase.from("listings").select("*").order("created_at", { ascending: false });
  if (!admin) query = query.eq("owner_id", context.userId);
  const { data: listings, error } = await query;
  if (error) throw new Error(error.message);
  const { data: reports, error: reportError } = admin ? await context.supabase.from("reports").select("*").order("created_at", { ascending: false }) : { data: [], error: null };
  const { data: refunds, error: refundError } = admin ? await context.supabase.from("refund_requests").select("*").order("created_at", { ascending: false }) : { data: [], error: null };
  if (reportError || refundError) throw new Error(reportError?.message ?? refundError?.message);
  return { admin: Boolean(admin), userId: context.userId, listings, reports: reports ?? [], refunds: refunds ?? [] };
});

export const updateUnits = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), units: unitsSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("listings").update({ available_units: data.units }).eq("id", data.id).eq("owner_id", context.userId).select("id");
    if (error) throw new Error(error.message);
    if (!rows.length) throw new Error("You can only update your own listings.");
    return { saved: true };
  });

export const reviewListing = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), reportId: z.string().uuid().optional(), decision: z.enum(["restore", "hide", "fake", "dismiss"]), units: unitsSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("review_listing", { _listing_id: data.id, _report_id: data.reportId ?? "00000000-0000-0000-0000-000000000000", _decision: data.decision, _units: data.units });
    if (error) throw new Error(error.message);
    return { saved: true };
  });

export const reviewRefund = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), status: z.enum(["approved", "declined", "paid"]), notes: z.string().max(500), paymentReference: z.string().max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("review_refund", { _request_id: data.id, _status: data.status, _notes: data.notes, _payment_reference: data.paymentReference });
    if (error) throw new Error(error.message);
    return { saved: true };
  });
