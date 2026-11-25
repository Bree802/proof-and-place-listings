import { RENTER_SAFETY_POINTS, RENTER_SAFETY_TITLE } from "@/lib/renter-safety";

export function RenterSafetyNote({ className = "" }: { className?: string }) {
  return (
    <aside
      role="note"
      className={`rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm ${className}`}
    >
      <p className="font-semibold text-destructive">{RENTER_SAFETY_TITLE}</p>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-foreground">
        {RENTER_SAFETY_POINTS.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </aside>
  );
}
