# emergent-dec-5 selective integration audit

Reviewed 2026-12-05. Source: `origin/emergent-dec-5` at `b405986`; production baseline: `963c424`. These histories have no common ancestor. A wholesale replacement would remove the existing Vite app, journal recovery, contact information, route metadata, content rules, and CI. Selected ideas were adapted to the existing application instead.

## Accepted

- Printable family book with optional cover name and dedication, contents, and chapters from saved entries. Drafts and Recently deleted entries are excluded. Cover details last for the visit. No upload or cloud service.
- Journal context: relationship, place, and approximate period, preserved in draft recovery, backups, Markdown, and the book.
- Device setting, Light, and Dark appearance choices; blocked storage does not disable the control.
- Journal privacy page and page-specific metadata. Family book remains noindex and uses generic metadata.
- Compatibility for text-only alternate journal exports. Audio-bearing imports fail explicitly before saving anything, rather than silently losing recordings.

## Findings and held work

Line references below refer to source commit b405986, not the integrated app.

| Priority | Finding | Evidence / required follow-up |
| --- | --- | --- |
| P1 | Draft content is publicly readable. | `backend/server.py:343–381` lists and retrieves plants and lineage without enforcing reviewed status. Seed inspection found 25 draft plants and six draft lineage notes. Enforce publication status on every public lookup and obtain Shy's approval before release. |
| P1 | Existing journals would disappear from the UI and recovery would regress. | `frontend/src/lib/journalDb.js:7,27` introduces a different IndexedDB store without migrating the existing localStorage journal and uses permanent deletion. Preserve recovery, trash, and versioned migration before adopting it. |
| P1 | Analytics conflicts with the privacy copy. | `frontend/public/index.html:103–110` initializes PostHog with session-recording configuration, while `frontend/src/pages/Privacy.jsx` claims no tracking. Actual recording behavior was not verified. Remove the integration or establish accurately disclosed, deliberate data handling before release. |
| P2 | Cloud audio needs abuse controls and a complete deletion policy. | `backend/server.py:498–547` accepts unauthenticated uploads, reads the whole payload before the size check, and marks metadata deleted without deleting the stored object. No application-level upload quota or rate limit was found. Validate storage lifecycle and failure recovery before adoption. |
| P2 | Admin authentication needs deployment-specific verification. | `backend/clerk_auth.py:112–130` verifies JWT signatures without explicit issuer/authorized-party validation; server CORS defaults to wildcard origins with credentials. Validate intended issuers, audiences/parties, session policy, and allowed origins. This audit does not establish an authentication bypass. |
| P2 | Audio import accepts arbitrary recording URLs. | `frontend/src/lib/journalDb.js:36,60` fetches imported recording URLs without a data-URL scheme restriction. Validate format, size, and content before supporting imports. |
| P2 | Content provenance and editorial readiness remain unresolved. | Seeded plant and lineage material and map claims require source-by-source review, precise safety references, attribution/consent decisions, and Shy's approval. A draft label alone is not a publication barrier. |

The editor/checklist, regional map and tour, local voice recorder, cloud audio/QR sharing, seeded content, alternate backend, and CRA/React 19 rewrite are held. The source branch and all its history remain intact. No provider credentials were provisioned or new content published.

## Preservation and recovery

- Original remote branch: `origin/emergent-dec-5`.
- Full local archive branch: `codex/archive-emergent-dec-5` at `b405986`.
- Actual local Git stash for alternate `frontend/` and `backend/`: `9a080b46743414095f1b1e4bfc6f6deb8bd5a36a`.
- Local tag `codex/held-emergent-dec-5` also anchors that stash commit. Stashes and this tag are local; the original remote branch preserves the complete rewrite remotely.

To inspect the held files without changing main:

```sh
git worktree add --detach /tmp/rootworks-revisit 963c424
git -C /tmp/rootworks-revisit stash apply 9a080b46743414095f1b1e4bfc6f6deb8bd5a36a
```

Use a different unused directory if needed. Do not pop the stash onto production main. To inspect the complete original rewrite, create a detached worktree from `codex/archive-emergent-dec-5` instead.

## Validation

27 tests passed, including recovery/trash regression coverage, book exclusion of drafts/deleted entries, new field export/import, alternate text-only import, audio rejection, private metadata, and blocked-storage appearance selection. Production build, content validation, and wording scan passed. Browser preview verified the book and theme selection; a mobile screenshot is saved alongside this report. React review checked lazy storage reads, accessible labels, stable keys, and no additional service dependencies.

Limits: backend, MongoDB, Clerk, cloud audio, and the full alternate deployment were reviewed statically, not exercised against provisioned services. Browser print invocation is covered by a test; physical print/PDF pagination was not independently verified. No approval of the seeded editorial material is implied.
