import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { TERMS } from "@/content/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms and conditions — Keja Direct" },
      { name: "description", content: "Fees, refund rules, and renter and host responsibilities on Keja Direct." },
      { property: "og:title", content: "Terms and conditions — Keja Direct" },
      { property: "og:description", content: "Fees, refund rules, and renter and host responsibilities on Keja Direct." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <LegalPage title="Terms and conditions" sections={TERMS} other={{ to: "/privacy", label: "Privacy policy" }} />,
});
