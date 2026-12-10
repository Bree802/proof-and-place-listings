export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
  numbered?: boolean;
  after?: string[];
  links?: { label: string; href: string }[];
};

export const TERMS: LegalSection[] = [
  {
    heading: "",
    paragraphs: [
      "Welcome to Keja Direct, our Rental Marketplace. By accessing or using our website, you agree to be bound by these Terms and Conditions. Please read them carefully before processing any payments.",
    ],
  },
  {
    heading: "1. Platform services & fees",
    paragraphs: [
      "The Platform operates as a dual-sided matching marketplace for Renters and Landlords/Caretakers. Certain features require microtransactions to execute:",
    ],
    items: [
      "Renter Contact Unlock Fee: Renters must pay a non-refundable fee of KES 50 to unlock the direct contact details of all Landlords and Caretakers for advertised listings for one month.",
      'Landlord/Caretaker Featured Reels Fee: Landlords or Caretakers must pay a fee of KES 1,000 to have their property video content placed into the prioritized, high-visibility "Reels" section of the website for promotional purposes.',
    ],
  },
  {
    heading: "2. Strict refund & stuck transaction policy",
    paragraphs: [
      "All payments made on the Platform for contact unlocks or featured Reel promotions are final and non-refundable, subject to the explicit technical exception outlined below:",
    ],
  },
  {
    heading: "2.1 Eligibility for a refund",
    paragraphs: [
      "A refund request will only be evaluated and processed if all of the following conditions are met sequentially:",
    ],
    numbered: true,
    items: [
      "System Failure: The user successfully completes the payment via M-Pesa or card, but the platform fails to unlock the contact or feature the Reel due to a technical error.",
      "Payment Verification: The user provides valid proof of transaction (e.g., M-Pesa transaction code), and our system administrators formally confirm that the funds were cleared into our merchant account.",
      "Reconnection Attempt: Our technical team must first attempt to manually push the transaction through, unlock the contact, or manually publish the featured Reel.",
    ],
    after: [
      "A monetary refund will only be issued if the system fails to deliver the specific digital benefit after a manual reconnection attempt has been exhausted by our support team.",
    ],
  },
  {
    heading: "2.2 How to dispute a stuck payment",
    paragraphs: [
      "If your payment went through but your service was not activated, you must initiate a resolution ticket within forty-eight (48) hours by emailing kejadirect@gmail.com with your Transaction ID, Registered Phone Number, and the listing details.",
    ],
  },
  {
    heading: "3.1 Renters",
    items: [
      "Unlocked contacts are provided strictly for individual communication regarding the specific rental listing.",
      "Bulk scraping, harvesting, or commercial redistribution of Landlord/Caretaker contact information is strictly prohibited and will result in an immediate account ban.",
      "Renters should never pay rent or deposit through the platform. All renters are required to do a physical visit to view the listing and read or sign the rental agreement with the landlord or caretaker.",
      "Renters are allowed to report landlords or caretakers who: (1) put pressure on them to pay rent or deposit before viewing the listing; (2) ask for viewing or booking fees; (3) claim the listing is not available.",
    ],
  },
  {
    heading: "3.2 Landlords & caretakers (Reels content guidelines)",
    items: [
      "By paying KES 1,000 to feature a video Reel, you warrant that you own the rights to the video content.",
      "Uploaded videos must not capture recognizable images of current tenants, neighbors, or third-party individuals without their explicit written consent under the Kenya Data Protection Act, 2019.",
      "We reserve the right to remove any video Reel that violates public decency, contains fraudulent imagery, or receives privacy complaints, without any liability for a refund.",
    ],
  },
];

export const PRIVACY: LegalSection[] = [
  {
    heading: "",
    paragraphs: [
      "Last updated: December 10, 2026.",
      "This Privacy Policy describes how our Rental Marketplace collects, uses, and discloses your personal data when you use our platform in compliance with the Kenya Data Protection Act, 2019.",
    ],
  },
  {
    heading: "1. Data controller & ODPC registration status",
    paragraphs: [
      "For the purposes of the Kenya Data Protection Act, 2019 (DPA), the Data Controller is: Keja Direct",
      "Email address: kejadirect@gmail.com",
      "Physical address: Meru, Kenya",
      "ODPC Registration Status: Keja Direct has formally submitted its application for registration as a Data Controller/Processor with the Office of the Data Protection Commissioner (ODPC) and is currently awaiting formal review and certificate issuance. Once issued, our ODPC registration certificate details will be published in this section. Pending certificate issuance, Keja Direct continues to uphold all statutory data protection principles, safeguards, and user rights required under the Act.",
    ],
  },
  {
    heading: "2. The data we collect",
    paragraphs: ["We collect and process the following categories of personal data:"],
    items: [
      "Identity Data: Account name and email address.",
      "Contact Data: Email address and host phone numbers.",
      "Location Data: Precise GPS coordinates on the website to facilitate local rental matches.",
      "Financial Data: M-Pesa phone numbers and transaction histories processed through our payment provider.",
      "Usage Data: Device-local terms acceptance, followed areas, alert settings, and read state. We do not add visitor analytics or analytics cookies.",
    ],
  },
  {
    heading: "3. Legal basis for processing",
    paragraphs: [
      "Under Section 30 of the Kenya DPA, we process your data under the following lawful bases:",
    ],
    items: [
      "Performance of a Contract: To facilitate communication between renters and hosts.",
      "Consent: For precise location tracking (which you can withdraw at any time).",
      "Legal Obligation: To comply with tax laws, fraud prevention rules, and statutory reporting requirements in Kenya.",
    ],
  },
  {
    heading: "4. Third-party data sharing",
    paragraphs: [
      "We do not sell your personal data. We share host contacts only with renters whose contact-unlock service is active.",
    ],
    items: [
      "Payment Processors: IntaSend processes platform payments.",
      "Cloud Infrastructure: Appwrite Cloud in Frankfurt, Germany stores application accounts, profiles, listing details, reports, refund requests, payment records, and uploaded proof videos.",
      "Place search: If you search by a place name, that search text is sent to OpenStreetMap's Nominatim geocoding service. Your current GPS position is not sent by that search.",
      "Static website hosting: GitHub Pages serves the app and may process request data under GitHub's privacy policy.",
    ],
  },
  {
    heading: "5. Data retention",
    paragraphs: [
      "We retain your personal data only for as long as your marketplace account remains active, or as long as necessary to fulfill the purposes outlined in this policy. Transaction records are held for a minimum of seven (7) years to comply with Kenyan financial and tax regulations.",
    ],
  },
  {
    heading: "6. Your data protection rights",
    paragraphs: ["Under the Kenya Data Protection Act, you have the right to:"],
    items: [
      "Access the personal data we hold about you.",
      "Rectify inaccurate or incomplete information.",
      "Object to or restrict the processing of your data.",
      'Request the erasure of your data ("Right to be Forgotten").',
      "Port your data to another platform in a structured format.",
    ],
    after: ["To exercise these rights, please email us at: kejadirect@gmail.com"],
  },
  {
    heading: "7. Complaints and redress",
    paragraphs: [
      "If you believe your data has been mishandled and we have failed to resolve your concern, you have the right to lodge a formal complaint with the Office of the Data Protection Commissioner (ODPC) via their official complaints portal at www.odpc.go.ke.",
    ],
  },
  {
    heading: "8. Account deletion and the right to erasure",
    paragraphs: [
      "You can request the deletion of your account at any time by emailing kejadirect@gmail.com.",
      "Upon receiving your request:",
    ],
    items: [
      "Profile Data: Your personal profile, uploaded video Reels, saved listings, and login credentials will be permanently deleted or irreversibly anonymized within thirty (30) days.",
      "Financial & Transactional Records: Under Kenyan financial and tax regulations, any history of payments made (such as your KES 50 contact unlocks or KES 1,000 Reel promotions) cannot be deleted immediately. We are legally required to retain transactional logs for a minimum of seven (7) years to comply with statutory audit and anti-money laundering laws. This data will be locked and isolated from everyday operational use until the statutory retention period expires.",
    ],
  },
];
