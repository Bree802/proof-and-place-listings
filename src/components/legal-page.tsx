import { Link } from "@tanstack/react-router";
import type { LegalSection } from "@/content/legal";

export function LegalPage({ title, sections, other }: { title: string; sections: LegalSection[]; other: { to: "/terms" | "/privacy"; label: string } }) {
  return (
    <main className="mx-auto max-w-md space-y-4 bg-background p-4 pb-12 text-sm leading-relaxed text-foreground">
      <div><p className="font-bold text-primary">Keja Direct</p><h1 className="text-2xl font-bold">{title}</h1><p className="text-muted-foreground">Last updated: November 2026</p></div>
      {sections.map((s, i) => {
        const List = s.numbered ? "ol" : "ul";
        return <section key={i} className="space-y-2">
          {s.heading && <h2 className="text-base font-semibold">{s.heading}</h2>}
          {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
          {s.items && <List className={`space-y-1 pl-5 ${s.numbered ? "list-decimal" : "list-disc"}`}>{s.items.map((it) => <li key={it}>{it}</li>)}</List>}
          {s.after?.map((p) => <p key={p}>{p}</p>)}
          {s.links?.map((link) => <p key={link.href}><a href={link.href} className="text-primary underline">{link.label}</a></p>)}
        </section>;
      })}
      <div className="flex gap-4 pt-4"><Link to="/listings" className="text-primary underline">Back to listings</Link><Link to={other.to} className="text-primary underline">{other.label}</Link></div>
    </main>
  );
}
