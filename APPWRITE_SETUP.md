# Appwrite setup checklist

The frontend is a static GitHub Pages app. It uses Appwrite Web SDK for account sessions, profile documents, uploads, and function executions. A trusted Appwrite Function performs listing writes, report/refund intake, and moderation; its API key must never be added to Vite variables or GitHub Pages.

## Project

- [ ] Use project `6b00eefc001109ecc0ca` in the Frankfurt region and database `6b00f265001429573122`.
- [ ] In **Project → Platforms**, add a Web platform for `bree802.github.io`. Add `localhost` for local development.
- [ ] In **Auth → Settings**, enable Email/Password authentication.
- [ ] Keep the existing `profiles` collection ID `6b00f6970007887a4506` and `payments` collection ID `payments`, or set their actual IDs in Vite variables and the corresponding Function variables below.
- [ ] Use the collection IDs `listings`, `reports`, `refund_requests`, and `user_roles`. If the existing collections use different IDs, override the matching `VITE_APPWRITE_*_COLLECTION_ID` values and Function variables.

## Collections and attributes

Create each attribute before adding its indexes. Unless marked otherwise, leave the default unset; the backend writes timestamps and state transitions.

### `listings`

Enable **Document Security**. Leave collection-level permissions empty. The Function writes owner-only document permissions; public listing data is returned by the trusted Function, not by direct collection reads.

| Attribute | Appwrite type | Size / values | Required |
|---|---|---:|---|
| `title` | String | 120 | Yes |
| `owner_id` | String | 36 | Yes |
| `available_units` | Integer | 32-bit | Yes |
| `area` | String | 120 | Yes |
| `type` | String | 5 (`house`, `shop`) | Yes |
| `rent_ksh` | Integer | 32-bit | Yes |
| `deposit_ksh` | Integer | 32-bit | Yes |
| `amenities` | String | 1,000 | Yes |
| `phone` | String | 15 | Yes |
| `secondary_phone` | String | 20 | No |
| `video_path` | String | 36 (Appwrite file ID) | Yes |
| `latitude` | Float | — | Yes |
| `longitude` | Float | — | Yes |
| `accuracy_m` | Float | — | Yes |
| `capture_code` | String | 4 | Yes |
| `created_at` | Datetime | ISO-8601 | Yes |
| `availability_updated_at` | Datetime | ISO-8601 | Yes |
| `review_required` | Boolean | — | Yes |
| `verified_fake` | Boolean | — | Yes |
| `featured_until` | Datetime | ISO-8601 | No |

Create indexes supporting these queries:

- `owner_id` + `created_at` (regular).
- `available_units` + `review_required` + `verified_fake` + `created_at` (regular).
- `area` + `type` + `available_units` + `review_required` + `verified_fake` + `created_at` (regular).

### `reports`

Enable **Document Security** and leave collection-level permissions empty. Reports are inserted and read only through the trusted Function.

| Attribute | Appwrite type | Size / values | Required |
|---|---|---:|---|
| `listing_id` | String | 36 | Yes |
| `reason` | String | 30 (`viewing_fee`, `payment_before_viewing`, `units_not_updated`) | Yes |
| `details` | String | 500 | No |
| `status` | String | 16 (`pending`, `upheld`, `dismissed`) | Yes; default `pending` |
| `created_at` | Datetime | ISO-8601 | Yes |
| `reviewed_at` | Datetime | ISO-8601 | No |
| `reviewed_by` | String | 36 | No |

Indexes: `listing_id` + `status` (regular), and `created_at` (regular).

### `refund_requests`

Enable **Document Security** and leave collection-level permissions empty. `status` has the database default `pending`; the Function deliberately does not accept or write renter-supplied status.

| Attribute | Appwrite type | Size / values | Required |
|---|---|---:|---|
| `listing_id` | String | 36 | Yes |
| `reason` | String | 40 (`contact_unlock_not_received`, `featured_listing_not_received`) | Yes |
| `contact_phone` | String | 15 | Yes |
| `payment_reference` | String | 120 | Yes |
| `details` | String | 500 | No |
| `status` | String | 16 (`pending`, `approved`, `declined`, `paid`) | Yes; default `pending` |
| `created_at` | Datetime | ISO-8601 | Yes |
| `review_notes` | String | 500 | No |
| `reviewed_at` | Datetime | ISO-8601 | No |
| `reviewed_by` | String | 36 | No |
| `refund_payment_reference` | String | 120 | No |
| `eligibility_confirmed` | Boolean | — | Yes; default `false` |

Indexes: `status` + `created_at` (regular), and `listing_id` (regular). The administrator must confirm payment and service eligibility before approval. `paid` is allowed only after approval and with an actual externally completed refund reference; the app never initiates a refund.

### `user_roles`

Enable **Document Security** and leave collection permissions empty. Do not grant users access to create or edit role documents.

| Attribute | Appwrite type | Size / values | Required |
|---|---|---:|---|
| `user_id` | String | 36 (Appwrite account ID) | Yes |
| `role` | String | 16 (`admin`) | Yes |

Create a **unique** index on `user_id` + `role`. After creating the administrator's Appwrite account, insert a document here from the Console with that account's exact `$id` and `role: admin`. Do not automatically promote the first account.

### `profiles` (existing ID: `6b00f6970007887a4506`)

Enable **Document Security**. Collection permissions: `read` = **Users**, `create` = **Users**, with no collection `update` or `delete`. Each profile document must grant `read` only to `user:<user_id>`; payment Functions use the server API key to update expiries.

| Attribute | Appwrite type | Size / values | Required |
|---|---|---:|---|
| `user_id` | String | 36 | Yes |
| `Role` | String | 10 (`tenant`, `host`) | Yes |
| `contact_unlock_expires_at` | Datetime | ISO-8601 | No |
| `featured_reel_expires_at` | Datetime | ISO-8601 | No |

Create a **unique** index on `user_id`.

### `payments` (existing ID: `payments`)

Enable **Document Security** and leave collection-level permissions empty. Only payment Functions use the server API key.

| Attribute | Appwrite type | Size / values | Required |
|---|---|---:|---|
| `user_id` | String | 36 | Yes |
| `plan_type` | String | 32 (`TENANT_UNLOCK`, `HOST_FEATURED_REEL`) | Yes |
| `amount` | Integer | 32-bit, KES | Yes |
| `phone_number` | String | 15 | Yes |
| `api_ref` | String | 64 | Yes |
| `status` | String | 16 (`PENDING`, `COMPLETE`, `FAILED`) | Yes |
| `mpesa_reference` | String | 120 | No |

Create a **unique** index on `api_ref`, plus a regular index on `user_id`.

## Videos bucket

- [ ] Bucket ID: `videos`.
- [ ] Enable **File Security**.
- [ ] Set maximum file size to at least **50 MiB** and allow `video/webm` and `video/mp4` (WebM/MP4 extensions).
- [ ] Bucket-level permissions: grant `create` to **Users**; leave `read`, `update`, and `delete` empty.
- [ ] Each uploaded file starts with `read`, `update`, and `delete` for its owner only. The Function adds `read` for **Any** only while its listing is public, and removes that permission when a report hides it or availability is zero. Keep file permissions enabled so the bucket does not make hidden proof public.
- [ ] The player uses Appwrite's direct range-capable file-view URL. This is not a custom no-store proxy; Appwrite file permissions are the visibility control.

## `listing-api` Function

- [ ] Create Function ID `listing-api`, runtime Node.js 22, entrypoint `src/main.js`, and deploy the contents of `functions/listing-api/`.
- [ ] Enable synchronous executions and grant the Function execute permission to **Any**. Public listing/report/refund calls need this; every management action independently requires an authenticated Appwrite user, and privileged actions check `user_roles`.
- [ ] Add these Function variables:

```text
APPWRITE_DATABASE_ID=6b00f265001429573122
APPWRITE_VIDEOS_BUCKET_ID=videos
APPWRITE_LISTINGS_ID=listings
APPWRITE_REPORTS_ID=reports
APPWRITE_REFUND_REQUESTS_ID=refund_requests
APPWRITE_USER_ROLES_ID=user_roles
APPWRITE_PROFILES_ID=6b00f6970007887a4506
APPWRITE_API_KEY=<server-only API key>
```

Appwrite supplies `APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID` at runtime. Create a server API key with only the required database read/write and storage read/update/delete scopes. Never put this key in `.env`, a Vite variable, or GitHub.

## Payment Functions

Deploy the existing `functions/trigger-mpesa-stk/` and `functions/intasend-webhook/` code as Node.js Functions. Allow signed-in user execution for `trigger_mpesa_stk`; allow public webhook execution for `intasend-webhook`, whose challenge check fails closed. Configure their server-only variables:

```text
APPWRITE_DATABASE_ID=6b00f265001429573122
APPWRITE_PROFILES_ID=6b00f6970007887a4506
APPWRITE_PAYMENTS_ID=payments
APPWRITE_LISTINGS_ID=listings
APPWRITE_API_KEY=<server-only API key>
INTASEND_SECRET_KEY=<IntaSend secret>
INTASEND_PUBLISHABLE_KEY=<IntaSend publishable key>
INTASEND_WEBHOOK_CHALLENGE=<random webhook challenge>
```

`APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID` are supplied by Appwrite. Configure IntaSend's callback to invoke the deployed webhook Function. The frontend calls `trigger_mpesa_stk`; set `VITE_APPWRITE_MPESA_FUNCTION_ID` if its Function ID differs.

## GitHub Pages

- [ ] In **Repository → Settings → Pages**, select **GitHub Actions** as the source.
- [ ] Push to `main`; `.github/workflows/deploy.yml` builds the Vite SPA, adds a `404.html` route fallback, and deploys `dist/`.
- [ ] The Vite base path is `/proof-and-place-listings/`; the expected URL is `https://bree802.github.io/proof-and-place-listings/`.
- [ ] No GitHub secrets are needed for the static build. Add any public ID overrides as repository variables only; never use secrets in `VITE_*` for server credentials.
