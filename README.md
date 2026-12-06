# Rootworks

**[rootworkers.tech](https://rootworkers.tech)** — a place to learn, keep and pass on Black American rootwork as a healing cultural practice: the plants and roots, how communities have traditionally used them, where each practice comes from, and the people who carried it.

Rootworks is a heritage and learning tool. It is not a religion, and it is not health care.

## What the first version includes
- **Plant & root library** — each entry gives names, documented traditional uses (as history, with a source), region and lineage, and a safety note.
- **Lineage notes** — where each practice comes from, credited to the regions, communities and elders it belongs to.
- **Family keeping journal** — a private place to record what your family did, who taught it and the stories behind it, with export.

## Two rules this project never breaks
1. **Cultural, not religious.** See [docs/content-rules.md](docs/content-rules.md).
2. **No health claims, ever.** The full word list is in [docs/content-rules.md](docs/content-rules.md); every change is checked automatically by `scripts/check_claims.py`.

> This is cultural and historical information, not medical advice. For any health concern, see a doctor.

## Running it
```bash
cd app
npm install
npm run dev        # http://localhost:5173
npm test
npm run validate-content
npm run build      # static site in app/dist
```
Library entries go in `content/plants/`, lineage notes in `content/lineage/`, each copied from the `_TEMPLATE.md` in that folder. The family journal is stored only in the visitor's browser; nothing is sent to a server.

## Status
Early build. Built by Ubuntu Markets LLC.

## Journal recovery and contact

Drafts save on each change in this browser and reopen after navigation or reload. Use **Download draft** for a portable copy. **Move to trash** keeps an entry in **Recently deleted**, where it can be restored; deleted entries remain in JSON backups. Drafts use a separate recovery slot and can be exported separately. Nothing is synced to a server. Clearing browser data clears entries, drafts, and trash.

Support and corrections are available at `/contact`: email `contact@ubuntu-markets.org`, the existing address published on the Ubuntu Markets website, or use the repository's public GitHub issues. Do not post private journal contents in public reports.

The build generates route-specific HTML titles, descriptions, canonical links, social metadata, a sitemap, and robots.txt. The journal is marked noindex and excluded from the sitemap. This is metadata generation, not full content prerendering. Node 22.12+ is required.
