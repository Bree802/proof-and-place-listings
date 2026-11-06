import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms and conditions — Keja Direct" },
      { name: "description", content: "Terms and conditions for renters and hosts using Keja Direct." },
      { property: "og:title", content: "Terms and conditions — Keja Direct" },
      { property: "og:description", content: "Terms and conditions for renters and hosts using Keja Direct." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <p className="text-sm font-bold text-primary">Keja Direct</p>
      <h1 className="mb-4 text-2xl font-bold">Terms and conditions</h1>
      <p className="text-muted-foreground">The full terms will be published here soon.</p>
      <Link to="/listings" className="mt-6 inline-block text-primary underline">Back to listings</Link>
    </main>
  );
}
