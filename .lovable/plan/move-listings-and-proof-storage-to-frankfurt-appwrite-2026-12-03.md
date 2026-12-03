# Move Listings and Proof Storage to Frankfurt Appwrite

## Goal

Move Keja Direct's remaining listing, proof-video, reporting, and review data from Lovable Cloud to the Frankfurt Appwrite project without disrupting the live site or losing access controls. Keep the current system intact until the destination and the full user flow are verified.

## Work

1. **Verify readiness and inventory**
   - Brenda reports the Frankfurt Appwrite project is ready; verify its database and file storage are configured and reachable before moving data.
   - Inventory the current tables, stored files, identity sources, and every screen/function that still depends on Lovable Cloud.
   - Map listing owners and administrator permissions explicitly; do not infer ownership or grant the first Appwrite account administrator access.
   - Confirm how existing site identities map to Appwrite accounts; keep current sign-in and payment access intact until that mapping is verified.

2. **Prepare the destination**
   - Define Appwrite collections, indexes, document permissions, storage buckets, and server-side operations for listings, reports, refunds, and review decisions.
   - Preserve private renter intake, pending-only submissions, protected review access, and server-controlled visibility and featured status.
   - Keep Appwrite payment profiles and IntaSend processing working; do not initiate or alter payments during this work.

3. **Copy and verify data safely**
   - Copy listing records and their media without deleting or changing the current source.
   - Compare record counts and media availability; verify owner access, hidden-listing rules, and private report/refund data before cutover.
   - Preserve GPS proof, stamped video playback, and the rule that renter thumbnails do not fetch video until tapped.

4. **Switch the app only after checks pass**
   - Update listing, upload, reporting, review, and storage access to use Appwrite while retaining existing safeguards.
   - Test listing creation, unit updates, all three immediate-takedown report reasons, admin review, refund intake, Reels eligibility, and renter playback.
   - Keep Lovable Cloud available as the fallback until the live Appwrite flow is verified; do not delete source records or files as part of cutover.

## Technical details

- Maintain one verified source of truth at each cutover stage; avoid unsynchronized dual writes.
- Keep credentials server-side and use the signed-in Appwrite identity for payment ownership. Never accept a browser-supplied user ID as proof of identity.
- Existing site sign-in and Appwrite payment sign-in are separate today. Map or link identities explicitly; do not promise one-login behavior until that mapping is tested.
- Treat Frankfurt as the destination, not the current data location, until region and migrated records/files are verified.

## Completion checks

- Destination region is verified as Frankfurt, and copied records and files are accounted for.
- Visibility, ownership, administrator review, renter privacy, and video access rules pass end-to-end checks.
- Existing payment accounts and payment confirmations remain intact, with no duplicate payment attempt.
- The live app reads and writes successfully against Appwrite before the old data is considered retired.