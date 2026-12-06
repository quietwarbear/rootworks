# Rootworks private review service

Node 24 service for the existing Vite frontend. Draft data is never a static web asset. The family journal remains browser-only and separate.

## Access

Clerk session tokens are verified with the official backend SDK, exact issuer and authorized origins. Each request also checks the session is active and the primary email is verified, allowlisted, and not banned/locked. Configure the reviewer allowlist with `shy@ubuntu-village.org`. No automatic first-user admin, email-domain access, or browser-controlled role. There is no publication or deletion endpoint in this review release. Reviewed records remain private.

Required backend variables:

- `REVIEW_DB_PATH`: persistent volume path, e.g. `/data/review.sqlite` (not ephemeral deployment storage).
- `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`: dedicated Rootworks Clerk instance.
- `CLERK_ISSUER`: exact instance frontend API URL.
- `ALLOWED_ORIGINS`: exact comma-separated frontend origins; production `https://rootworkers.tech`.
- `REVIEWER_EMAILS`: exact comma-separated verified reviewer emails. Do not configure broad domain rules.
- `PORT`: supplied by hosting, defaults to 3001.

Frontend: set `VITE_REVIEW_API_URL` to the service's HTTPS origin. This is not a secret. Only the editor loads Clerk. Sign-in is disabled if server configuration is incomplete. Public requests read only a distinct published-snapshot table, currently empty. Drafts, counts, review notes, and private map associations require authorization. Responses use `no-store`; editor HTML is noindex.

## Durable deployment

Deploy `review-service/` separately as a single instance with a mounted persistent volume and daily volume backups. SQLite uses WAL, a busy timeout, atomic writes, append-only revision history, and optimistic revision checking. Do not run multiple replicas with separate volumes or place the database on ephemeral/serverless storage. Mount ownership must allow the Node process to write. Schedule and verify a backup restore before real review edits begin. Database/storage and Clerk provider administrators also have access; this is access control, not end-to-end encryption.

## Private seed import

Keep the seed outside this repository and outside frontend/public or build directories. It contains unverified editorial material. `npm run import -- /private/path/packet.json` requires `REVIEW_DB_PATH`. It imports absent slugs only, forces drafts, clears review checks, and never publishes. Do not include private consent documents in the seed. Use exact historical and safety citations during review; an imported citation is not an approval.

Editing reviewed content resets its checklist. Save conflicts preserve form text. Unsaved edits are kept only in component memory, with navigation warnings and a downloadable working copy. Sign-out drops the workspace. Revision history is retained server-side; no automated expiry or purge is implemented.

## Publication hold

Review and publication are separate. There is deliberately no publication API in this release. A future explicitly authorized publishing step must validate source/safety/permission checks, strip private review metadata, require all referenced regions/lineage to be public, and create an immutable public snapshot. Never copy draft rows into public responses or use `status=reviewed` as public eligibility.

Legacy static Markdown is bundled only when explicitly `status: published`, with nonempty `approved_by` and valid `published_at`. Unpublished files are excluded before bundling and metadata generation. Private drafts should still be stored outside the repository; Git hosting visibility is separate from website visibility.

## Tests

`npm ci && npm test` exercises unauthorized requests, direct URLs, query overrides, session/email authorization, review validation, private saves, conflicts, no publication/deletion route, and persistence across database reopen. Frontend tests cover private labels, map keyboard navigation, failed-save retention and build-time draft exclusion. Live Clerk sign-in must also be verified with an allowlisted account and a denied account before handoff.

References: [Clerk token verification](https://clerk.com/docs/reference/backend/verify-token), [Clerk session verification](https://clerk.com/docs/reference/backend/sessions/get-session), [Clerk React provider](https://clerk.com/docs/react/reference/components/clerk-provider).

## Deployment checkpoint — 2026-12-05

The dedicated Railway service is running at `https://rootworks-review-production.up.railway.app` with a persistent `/data` volume. The private starter packet imported 25 plants, six lineage notes and five regions. A subsequent restart imported zero duplicates. Unauthenticated editor requests return 401; all three public collections remain empty.

Clerk production account and server credentials are configured. All six production DNS records were verified in Clerk and the authentication domain serves valid HTTPS; Shy's real sign-in and save flow has **not** been verified. The allowlist is `shy@ubuntu-village.org`, requiring a verified email and active session. No invitation has been sent. Railway native volume backups require Pro, so automatic encrypted snapshots now go to a separate private object-storage bucket on the existing plan. See [BACKUPS.md](BACKUPS.md) for scheduling, retention, recovery, verification and costs. The editor still provides a full private JSON export. A volume and its on-volume history alone are not independent backups.

The website changes were merged to main at `9923fdd`; Vercel deployed that commit and GitHub checks passed. Vercel has the production public API URL configured. No starter content is published, and this service intentionally offers no publication endpoint.

### Private autosave and browser recovery

The editor saves after about one second without typing (or five seconds of continuous editing). Successful responses acknowledge the revision without replacing newer typing. Network errors retry with a capped delay; revision conflicts pause for explicit comparison. Saving and review status changes remain private.

Pending changes are encrypted with AES-GCM in browser storage. Each authorized reviewer receives a stable, random key from `/api/editor/recovery-key`; the key remains in memory in the browser and is stored in the private SQLite database, including its encrypted backups. Browser recovery is scoped to reviewer, entry type and identifier. An unreadable copy locks the form rather than overwriting it. Clearing browser storage removes these copies. Downloaded working copies are plaintext and should be kept private.

### Private version history

Authenticated reviewers can list saved revisions in pages of 50 and inspect a version alongside its predecessor. History covers plant entries, lineage notes and regions, including notes, citations, associations and map coordinates. It uses the existing immutable history table; earlier autosaves are available too.

Restoring posts a historical version number and the expected current revision. The service reads the saved content itself, resets status to draft and clears review checks, then appends a new revision using the normal optimistic save transaction. Stale restores return 409. Original revisions and public snapshots are never changed. The editor requires pending edits to finish saving before restore and locks its fields while history is open. History endpoints inherit reviewer authentication and private/no-store headers.

### History and cultural representation

The private editor supports `history` and `media` entries with separate review checklists. Both use the same authenticated saves, recovery, version history, restore and backup mechanisms as the existing records. Restores reset review status. Public `/history` contains only a preparation notice and planned subsection labels; it imports no private packet or draft data. No publication route is provided.

Initial content packets stay outside the repository and frontend build. For a one-time service bootstrap, a private deployment context may include a packet and invoke `node import.js /srv/history-seed.json` before starting the service. This inserts absent slugs only. After verifying the import, redeploy the ordinary Dockerfile so subsequent starts do not depend on the packet. Do not bundle the packet in the public app or commit it to Git.
