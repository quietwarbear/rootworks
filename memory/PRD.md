# Rootworks PRD

## Original problem statement
Rootworks: a place to learn, keep and pass on Black American rootwork as a healing cultural practice. Library of plants and roots (searchable), lineage notes, family journal (on device, exportable). Rules: cultural not religious; never a health claim; disclaimer on every page; no entry without a source and safety note. 20–30 plant entries, 3–5 lineage notes, voice recordings in the journal, printed family book, lineage map by region, links plant → lineage. Not built on purpose: social feed, selling herbs, plant-for-symptom suggestions. Phase 3 (later): accounts/family sharing, contributor program, phone app, paid tier, printed books for sale, courses.

## User choices
Core + phase 2; agent drafted entries from published sources (marked Draft); no living elders named; private editor via sign-in (ADMIN_EMAIL=hodari@ubuntu-village.org); voice recordings kept on device; colour scheme suggested (parchment, moss green, clay, ochre).

## Architecture
FastAPI + MongoDB (plants, lineage, users, meta), seed from backend/seed_data.py (each seed slug inserted once). Clerk (Emergent-managed) for editor sign-in, roles admin/member. React + Tailwind frontend; journal in IndexedDB (lib/journalDb.js), audio blobs inline, export/import JSON with base64 audio.

## Implemented (Dec 2026)
- Iteration 3: opt-in cloud voice backup (secret link per recording, delete key kept in journal, soft delete), /listen/c/:token, privacy page, regions editable in DB (editor Regions tab; tour order from regions), review checklist (reviewed only when all ticked; any edit resets to draft), elder name guard on credits
- Iteration 2: dark mode (toggle, persisted; book stays paper), guided map tour (in URL), keyboard-accessible map, elder consent records on lineage notes (agreement date + private storage location, public API hides storage), QR voice codes in the family book → /listen page (plays from on-device journal only), public site works when sign-in is unavailable (4s timeout)
- 25 plant entries, 6 lineage notes (Gullah Geechee, Delta/Black Belt, New Orleans Creole, Healers in the Quarters, Granny Midwives, Afro-Appalachia), all Draft
- Library search by names only (never by use), region/part filters; plant detail with safety note, sources, lineage links
- Lineage notes with credits, linked plants; stylised SVG region map
- Family Journal (IndexedDB), voice recording (MediaRecorder), export/import (newer local entries kept)
- Printable Family Book (cover, dedication, contents, chapters, safety notes)
- Editor (admin only): create/edit/delete plants & lineage, server enforces sources + safety + health-claim phrase check; People tab for roles

## Backlog
- P1: site still loads if sign-in service is down; keyboard access on map; stop CORS credentials for all origins; revoked-session check
- P1: curator review of all draft entries; add elders with written agreement
- P2: Phase 3 items (accounts & family sharing, contributor program, paid tier, phone app, printed books for purchase)
