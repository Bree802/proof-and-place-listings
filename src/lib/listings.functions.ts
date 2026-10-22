import { createServerFn } from "@tanstack/react-start";

export const getPublicListings = createServerFn({ method: "GET" }).handler(async () => {
  const { publicBackend } = await import("@/lib/public-backend.server");
  const { data, error } = await publicBackend().from("listings").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return data;
});
