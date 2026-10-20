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
