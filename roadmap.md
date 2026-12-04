# Roadmap

- [x] Add renter search by map pin, location name, or current location, with nearby available listings.
- [x] Add host location wording, deposit, amenities, and an optional recommended second contact.

- [x] Add the public breach-response protocol, clarify authorized agent assistance, and verify the privacy page on phone and desktop.

- [x] Add opt-in, device-local in-site alerts for new house listings in chosen areas; add area entry and verify matching, read state, and persistence.
- [x] Check refund completion and verify request privacy and pending-only intake.

- [x] Add private renter refund requests for listing-access payments, pending Brenda's review, and verify eligibility rules.

- [x] Replace generic save connection warnings with actual error details, failed step, and video file size.

- [x] Proof clip length: user-selectable, capped at 60 seconds (picker 10/30/60, default 60)
- [x] Record at 720p resolution explicitly (1280×720 landscape or 720×1280 portrait)
- [x] Verify build passes after edits
- [x] Check phone-sized 60-second recording, GPS rejection, and saved playback with simulated camera/GPS
- [x] Fix camera lifecycle, recording errors, and playback issues found
- [x] Report actual-phone camera/GPS testing as requiring the user's device

- [x] Store available-unit counts and server-timed updates; hide zero-unit listings.
- [x] Immediately hide outdated-availability reports pending Brenda's review, including video access.
- [x] Add secure caretaker updates and administrator review, with sign-in.
- [x] Verify availability/refund rule tests, public pages, and database privilege restrictions.
- [ ] Verify signed-in listing updates, report review, and refund approval/payment readback; blocked by no registered auth users.

- [x] Finish protected refund/report review and manual payment tracking.
- [ ] Grant Brenda review access after she signs in and her account is confirmed; no auth users exist yet.

- [x] Build reusable Appwrite M-Pesa prompts for KSh 50 contact unlock and KSh 1,000 Featured Reel, with profile polling and expiry-based UI gates.
- [x] Confirm Intasend approval and choose permanent Appwrite email/password authentication with tenant/host profiles.
- [x] Add Appwrite email/password sign-up/sign-in, automatic Profiles creation, and require sign-in before opening payment modals.
- [x] Extend payment confirmation polling from 45 seconds to 90 seconds.
- [ ] Deploy and verify function version `2026-11-26-native-https-v3` without a charge, then verify one KSh 50 M-Pesa prompt and profile unlock; v2 confirmed the failure was in node-appwrite while saving the payment record, before IntaSend, so both payment functions now use native Appwrite HTTPS requests.
- [x] Add Terms of Use and Privacy Policy pages from Brenda's uploaded documents and link them from the site.
- [x] Describe the planned Frankfurt, Germany data location and Appwrite migration without claiming data has already moved.
- [ ] Verify the Frankfurt database and video storage, then safely migrate and verify listings, proof videos, and review data. Brenda provided collection IDs `listings`, `reports`, `refund_requests` and bucket ID `videos`; the migration key is stored securely, but its access scopes and database/storage connectivity still need verification. The three listings without recorded owners will be excluded from the copy; source records remain untouched. No listing data or videos have moved.
- [x] Keep the host KSh 1,000 Featured Reel payment button available during launch month.
- [x] Show location and GPS proof in Reels to all renters; reveal full listing details and contacts only with an active tenant contact unlock.
