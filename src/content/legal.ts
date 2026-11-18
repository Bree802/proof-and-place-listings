export type LegalSection = { heading: string; paragraphs?: string[]; items?: string[]; numbered?: boolean; after?: string[]; links?: { label: string; href: string }[] };

export const TERMS: LegalSection[] = [
  { heading: "", paragraphs: ["Welcome to Keja Direct, our Rental Marketplace. By accessing or using our website, you agree to be bound by these Terms and Conditions. Please read them carefully before processing any payments."] },
  { heading: "1. Platform services & fees", paragraphs: ["The Platform operates as a dual-sided matching marketplace for Renters and Landlords/Caretakers. Certain features require microtransactions to execute:"], items: [
    "Renter Contact Unlock Fee: Renters must pay a non-refundable fee of KES 50 to unlock the direct contact details of all Landlords and Caretakers for advertised listings for one month.",
    "Landlord/Caretaker Featured Reels Fee: Landlords or Caretakers must pay a fee of KES 1,000 to have their property video content placed into the prioritized, high-visibility \"Reels\" section of the website for promotional purposes.",
  ] },
  { heading: "2. Strict refund & stuck transaction policy", paragraphs: ["All payments made on the Platform for contact unlocks or featured Reel promotions are final and non-refundable, subject to the explicit technical exception outlined below:"] },
  { heading: "2.1 Eligibility for a refund", paragraphs: ["A refund request will only be evaluated and processed if all of the following conditions are met sequentially:"], numbered: true, items: [
    "System Failure: The user successfully completes the payment via M-Pesa or card, but the platform fails to unlock the contact or feature the Reel due to a technical error.",
    "Payment Verification: The user provides valid proof of transaction (e.g., M-Pesa transaction code), and our system administrators formally confirm that the funds were cleared into our merchant account.",
    "Reconnection Attempt: Our technical team must first attempt to manually push the transaction through, unlock the contact, or manually publish the featured Reel.",
  ], after: ["A monetary refund will only be issued if the system fails to deliver the specific digital benefit after a manual reconnection attempt has been exhausted by our support team."] },
  { heading: "2.2 How to dispute a stuck payment", paragraphs: ["If your payment went through but your service was not activated, you must initiate a resolution ticket within forty-eight (48) hours by emailing kejadirect@gmail.com with your Transaction ID, Registered Phone Number, and the listing details."] },
  { heading: "3.1 Renters", items: [
    "Unlocked contacts are provided strictly for individual communication regarding the specific rental listing.",
    "Bulk scraping, harvesting, or commercial redistribution of Landlord/Caretaker contact information is strictly prohibited and will result in an immediate account ban.",
    "Renters should never pay rent or deposit through the platform. All renters are required to do a physical visit to view the listing and read or sign the rental agreement with the landlord or caretaker.",
    "Renters are allowed to report landlords or caretakers who: (1) put pressure on them to pay rent or deposit before viewing the listing; (2) ask for viewing or booking fees; (3) claim the listing is not available.",
  ] },
  { heading: "3.2 Landlords & caretakers (Reels content guidelines)", items: [
    "By paying KES 1,000 to feature a video Reel, you warrant that you own the rights to the video content.",
    "Uploaded videos must not capture recognizable images of current tenants, neighbors, or third-party individuals without their explicit written consent under the Kenya Data Protection Act, 2019.",
    "We reserve the right to remove any video Reel that violates public decency, contains fraudulent imagery, or receives privacy complaints, without any liability for a refund.",
  ] },
];

export const PRIVACY: LegalSection[] = [
  { heading: "", paragraphs: ["This Privacy Policy describes how our Rental Marketplace collects, uses, and discloses your personal data when you use our platform in compliance with the Kenya Data Protection Act, 2019."] },
  { heading: "1. Data controller details", paragraphs: ["For the purposes of the DPA, the Data Controller is: Keja Direct", "Email address: kejadirect@gmail.com", "Physical address: Meru, Kenya"] },
  { heading: "2. The data we collect", paragraphs: ["We collect and process the following categories of personal data:"], items: [
    "Identity Data: Full name, national ID/passport number (for landlord/caretaker verification).",
    "Contact Data: Email address and phone numbers.",
    "Location Data: Precise GPS coordinates on the website to facilitate local rental matches.",
    "Financial Data: M-Pesa phone numbers and transaction histories processed through our secure payment gateways.",
    "Usage Data: Pages visited, browser and device information, clicks, and error diagnostics as described in section 10. Lovable's visitor analytics does not keep IP addresses or identify visitors.",
  ] },
  { heading: "3. Legal basis for processing", paragraphs: ["Under Section 30 of the Kenya DPA, we process your data under the following lawful bases:"], items: [
    "Performance of a Contract: To facilitate communication between renters and hosts.",
    "Consent: For marketing communications and precise location tracking (which you can withdraw at any time).",
    "Legal Obligation: To comply with tax laws, fraud prevention rules, and statutory reporting requirements in Kenya.",
  ] },
  { heading: "4. Third-party data sharing", paragraphs: ["We do not sell your personal data. We share host contacts only with renters on the platform."], items: [
    "Payment Processors: Intasend securely processes platform fees.",
    "Cloud Infrastructure: Our application database and uploaded videos currently use Lovable Cloud. We plan to migrate the database and video storage to Appwrite in Frankfurt, Germany. This migration has not yet been completed; Frankfurt is the intended data location, not a confirmed location for data currently stored on the platform.",
  ] },
  { heading: "5. Data retention", paragraphs: ["We retain your personal data only for as long as your marketplace account remains active, or as long as necessary to fulfill the purposes outlined in this policy. Transaction records are held for a minimum of seven (7) years to comply with Kenyan financial and tax regulations."] },
  { heading: "6. Your data protection rights", paragraphs: ["Under the Kenya Data Protection Act, you have the right to:"], items: [
    "Access the personal data we hold about you.",
    "Rectify inaccurate or incomplete information.",
    "Object to or restrict the processing of your data.",
    "Request the erasure of your data (\"Right to be Forgotten\").",
    "Port your data to another platform in a structured format.",
  ], after: ["To exercise these rights, please email us at: kejadirect@gmail.com"] },
  { heading: "7. Complaints and redress", paragraphs: ["If you believe your data has been mishandled and we have failed to resolve your concern, you have the right to lodge a formal complaint with the Office of the Data Protection Commissioner (ODPC) via their official complaints portal at www.odpc.go.ke."] },
  { heading: "8. Account deletion and the right to erasure", paragraphs: ["You can request the deletion of your account at any time by emailing kejadirect@gmail.com.", "Upon receiving your request:"], items: [
    "Profile Data: Your personal profile, uploaded video Reels, saved listings, and login credentials will be permanently deleted or irreversibly anonymized within thirty (30) days.",
    "Financial & Transactional Records: Under Kenyan financial and tax regulations, any history of payments made (such as your KES 50 contact unlocks or KES 1,000 Reel promotions) cannot be deleted immediately. We are legally required to retain transactional logs for a minimum of seven (7) years to comply with statutory audit and anti-money laundering laws. This data will be locked and isolated from everyday platform operations.",
  ] },
  { heading: "9. Data security and breach response", paragraphs: ["If we discover a database leak or unauthorized access, Keja Direct's responsible team will follow this response protocol. These are team responsibilities, not an automated breach-response service:"], numbered: true, items: [
    "Containment: The IT lead will aim to isolate the affected server, database or exposed service within one hour of becoming aware of the incident, using the hosting provider's available controls. We may temporarily restrict affected features to prevent further exposure.",
    "Breach register: Record when the incident was discovered, the affected systems and data, the likely cause, actions taken and people responsible. Preserve relevant logs and evidence securely without publishing personal data.",
    "Assessment and notification: Determine which personal data was affected, who may be at risk and whether access or disclosure occurred. Where required by the Kenya Data Protection Act, notify the Office of the Data Protection Commissioner (ODPC) without delay and within 72 hours of becoming aware of the breach. Notify affected people without undue delay when required, explaining the likely impact, protective steps and a contact for help.",
    "Remove the cause: Revoke compromised sessions, rotate exposed credentials through secure provider controls, remove unauthorized access and correct the vulnerability or incorrect access permissions. Do not place replacement secrets in source code or public incident reports.",
    "Recover safely: Check the integrity of records and videos, restore from a verified clean backup where one is available and needed, and test sign-in, listing visibility, private reports, refund requests and video access before reopening affected services.",
    "Prevent recurrence: Review the cause and response, strengthen access controls and review provider logs for further suspicious activity. Document corrective actions and update this policy when practices change.",
  ], after: ["AI-assisted remediation: When Brenda requests assistance and grants the necessary access, our development agent can examine available logs and code, identify likely causes, propose and implement authorized fixes, and test that private data remains protected. The agent cannot continuously monitor the site, guarantee detection or recovery, independently isolate hosting without access, or notify regulators and affected people on its own. Brenda and the responsible team coordinate hosting-provider actions and send required notices.", "To report a suspected breach, email kejadirect@gmail.com. Do not include passwords, access tokens or unnecessary personal information."] },
  { heading: "10. Visitor analytics and browser storage", paragraphs: ["On the published site, Lovable's visitor analytics records pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks on buttons and links. Clicks are recorded for every visitor because this site has no analytics consent banner. Page visits, time on page, page speed and errors are also recorded for every visitor, without cookies and without identifying anyone.", "Lovable's visitor analytics uses no cookies, stores nothing on the visitor's device, does not keep IP addresses and does not identify visitors. Detailed analytics data is kept for 90 days and daily summaries for a year.", "Lovable collects this data for us. Lovable's privacy policy explains how it handles it."], links: [{ label: "Lovable's privacy policy", href: "https://lovable.dev/privacy" }], items: [
    "Sign-in: Google or Lovable receives the information needed to authenticate you. Lovable Cloud stores your account and session information, and a sign-in session is saved in browser storage so you stay signed in.",
    "Device-local choices: This site saves your terms acceptance, followed areas, alert settings and which alerts you have read in your browser. These choices remain on this device until changed or cleared; they are not an email or phone notification subscription.",
    "Camera and location: With your permission, the browser accesses your live camera and precise GPS location to make stamped proof videos. Saved videos, coordinates, accuracy, listing details and host contact details are sent to Lovable Cloud. Videos and location stamps are shown with publicly visible listings; reports and refund requests are kept for authorized review.",
    "Error reporting: Site errors and associated diagnostic context are sent to Lovable to help investigate failures. This site does not currently send additional custom analytics events.",
    "Payments: Payment collection is paused while Intasend approval is pending. Intasend is the intended payment provider, not a currently connected checkout. Payment references submitted in refund requests are stored in Lovable Cloud for review.",
  ] },
];
