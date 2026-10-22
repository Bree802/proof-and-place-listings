import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, CheckCheck, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ALERT_STORAGE_KEY, emptyPreferences, matchesWatch, normalizeArea, parsePreferences, type AlertPreferences } from "@/lib/listing-alerts";

export function ListingAlerts({ onView }: { onView: (listing: Tables<"listings">) => void }) {
  const [preferences, setPreferences] = useState<AlertPreferences>(emptyPreferences);
  const [ready, setReady] = useState(false);
  const [area, setArea] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    try { setPreferences(parsePreferences(localStorage.getItem(ALERT_STORAGE_KEY))); }
    catch { setError("Your alert choices cannot be remembered on this device."); }
    setReady(true);
  }, []);
  const save = (next: AlertPreferences) => {
    try { localStorage.setItem(ALERT_STORAGE_KEY, JSON.stringify(next)); setError(""); }
    catch { setError("Your alert choices cannot be remembered on this device."); }
    setPreferences(next);
  };
  const alerts = useQuery({
    queryKey: ["area-alerts", preferences.enabled, preferences.areas],
    enabled: ready && preferences.enabled && preferences.areas.length > 0,
    refetchInterval: 60_000,
    refetchOnWindowFocus: "always",
    queryFn: async () => {
      const earliest = preferences.areas.map((watch) => watch.since).sort()[0];
      if (!earliest) return [];
      const listings: Tables<"listings">[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error: fetchError } = await supabase.from("listings").select("*")
          .gt("available_units", 0).eq("review_required", false).eq("verified_fake", false)
          .eq("type", "house").in("area", preferences.areas.map((watch) => watch.area))
          .gt("created_at", earliest).order("created_at", { ascending: false }).order("id")
          .range(offset, offset + 999);
        if (fetchError) throw fetchError;
        listings.push(...data);
        if (data.length < 1000) break;
      }
      return listings.filter((listing) => matchesWatch(listing, preferences));
    },
  });
  const items = preferences.enabled ? alerts.data ?? [] : [];
  const unread = items.filter((listing) => !preferences.readIds.includes(listing.id));
  const markRead = (ids: string[]) => save({ ...preferences, readIds: [...new Set([...preferences.readIds, ...ids])] });
  return <section className="mb-5 space-y-3 border-y py-4" aria-labelledby="area-alert-heading">
    <div className="flex items-center justify-between gap-3">
      <h2 id="area-alert-heading" className="flex items-center gap-2 font-semibold"><Bell className="size-4 text-primary" />Area alerts{unread.length > 0 && <span className="text-sm text-primary">({unread.length} new)</span>}</h2>
      <Switch aria-label="Enable area alerts" checked={preferences.enabled} disabled={!ready} onCheckedChange={(enabled) => save({ ...preferences, enabled })} />
    </div>
    {preferences.enabled && <>
      <form className="flex items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        const normalized = normalizeArea(area);
        if (!normalized) return;
        if (preferences.areas.some((watch) => watch.area === normalized)) { setError("You already follow this area."); return; }
        save({ ...preferences, areas: [...preferences.areas, { area: normalized, since: new Date().toISOString() }] });
        setArea("");
      }}>
        <label className="min-w-0 flex-1 text-sm font-medium">House-hunting area<input className="field" value={area} onChange={(event) => setArea(event.target.value)} required maxLength={120} placeholder="e.g. Kilimani" /></label>
        <Button type="submit" size="icon" className="mb-1 shrink-0" aria-label="Follow area" title="Follow area"><Plus className="size-4" /></Button>
      </form>
      <ul className="space-y-1">
        {preferences.areas.map((watch) => <li key={watch.area} className="flex items-center justify-between border-b py-1 text-sm">
          <span className="capitalize">{watch.area}</span><Button type="button" variant="ghost" size="icon" aria-label={`Stop following ${watch.area}`} title={`Stop following ${watch.area}`} onClick={() => save({ ...preferences, areas: preferences.areas.filter((item) => item.area !== watch.area) })}><X className="size-4" /></Button>
        </li>)}
      </ul>
      {alerts.isError && <div role="alert" className="text-sm text-destructive">New listings could not load. <Button variant="outline" size="sm" onClick={() => alerts.refetch()}>Retry alerts</Button></div>}
      {alerts.isFetching && !alerts.data && preferences.areas.length > 0 && <p className="text-sm text-muted-foreground" role="status">Checking new listings…</p>}
      {!alerts.isFetching && !alerts.isError && preferences.areas.length > 0 && items.length === 0 && <p className="text-sm text-muted-foreground" role="status">No new houses in your areas yet.</p>}
      {items.length > 0 && <>
        <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">New houses</h3><Button variant="ghost" size="icon" title="Mark all as read" aria-label="Mark all alerts as read" disabled={!unread.length} onClick={() => markRead(items.map((item) => item.id))}><CheckCheck className="size-4" /></Button></div>
        <ul className="space-y-2" aria-label="New listing alerts">{items.map((listing) => <li key={listing.id} className="border-l-2 border-primary pl-3 text-sm">
          <div className="flex items-start justify-between gap-2"><p className="break-words font-semibold">{listing.title}</p>{!preferences.readIds.includes(listing.id) && <span className="shrink-0 text-primary">New</span>}</div>
          <p className="capitalize text-muted-foreground">{listing.area} · KSh {listing.rent_ksh.toLocaleString("en-KE")}/month</p>
          <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={() => { markRead([listing.id]); onView(listing); }}>View listing</Button>
        </li>)}</ul>
      </>}
    </>}
    {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
  </section>;
}