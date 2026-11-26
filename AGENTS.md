<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep capture validation, dimensions, codec fallback, and elapsed-time calculations in a browser-safe proof-recording module with rule tests so phone behavior and limits remain consistent.
- Record a fixed canvas frame matched to camera orientation, keep the source video rendered offscreen, and clean up camera/recorder streams on navigation so mobile browsers do not leave cameras active.
- Repair WebM duration before upload and refresh signed video links on playback retry so stored clips remain seekable and recover from expired links.
- Normalize save failure diagnostics in a browser-safe helper so returned and thrown errors retain their step and file-size context consistently.
- Keep refund requests as private, insert-only renter intake with database-default pending status; renter input must never approve refunds or initiate payments.
- Keep area-alert matching and preference parsing in a browser-safe tested module; canonical listing areas live in the database, while opted-in areas and read state are device-local and hydrated after mount because no renter account system exists.
- Require authenticated listing ownership for creation and unit-count updates; legacy ownerless listings require administrator confirmation rather than inferred ownership.
- Enforce public listing visibility in RLS and serve proof through a no-store, range-capable visibility-checked endpoint so hidden listings cannot issue reusable public video links.
- Keep administrator privileges in protected user_roles rows; protected management server functions use bearer authentication and database-checked review RPCs, with no first-user automatic administrator assignment.
- Track refund approval and externally completed payment separately; require confirmed eligibility and a real payment reference before recording a refund as paid.
- Keep whole-unit validation and visibility predicates in the browser-safe availability module with rule tests.
- Appwrite is the planned replacement for application database and storage; preserve the working Lovable Cloud integration until the destination project and migration are verified to avoid losing records, video access, or permission controls.
- Appwrite owns permanent email/password payment accounts, tenant/host Profiles, and M-Pesa executions while listings, proof videos, and existing accounts remain on Lovable Cloud; use the Appwrite session user for payments, never a browser-supplied user ID as proof of identity.
- Keep M-Pesa plan prices, phone normalization, and profile-expiry gates in a browser-safe module with rule tests; confirm payment by reading the Profiles row rather than letting the browser write its own access expiry.
- Keep external legal references in the shared legal-section link field so policy citations render as accessible links without parsing arbitrary HTML.
- Reels eligibility lives in src/lib/reels.ts with rule tests; paid featuring is stored as listings.featured_until, which only admins/payment processing may set.
