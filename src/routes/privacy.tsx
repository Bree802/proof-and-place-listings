import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { PRIVACY } from "@/content/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — Keja Direct" },
      { name: "description", content: "How Keja Direct collects, uses and protects your personal data under the Kenya Data Protection Act." },
      { property: "og:title", content: "Privacy policy — Keja Direct" },
      { property: "og:description", content: "How Keja Direct collects, uses and protects your personal data under the Kenya Data Protection Act." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <LegalPage title="Privacy policy" sections={PRIVACY} other={{ to: "/terms", label: "Terms and conditions" }} />,
});
