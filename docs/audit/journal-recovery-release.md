# Journal recovery and metadata follow-up

Implemented automatic draft saving on each field change, recovery on navigation/reload, draft download, and confirmed draft discard. Failed draft writes show a warning; failed entry writes keep the draft open. Deletion now stores a timestamp on the existing entry in the same local-storage write. Recently deleted entries persist across reload, can be restored, and survive backup export/import. There is no automatic expiry or permanent-delete control.

Added unique titles/descriptions, canonical links, Open Graph and Twitter metadata, generated HTML metadata for direct requests, sitemap.xml, and robots.txt. Journal metadata contains no user text and is noindex. Added a public Contact & corrections page in the footer and About page. GitHub API confirmed the public repository has issues enabled; no email address was invented. A private email channel remains dependent on the owner providing its address.

Validation: 23 tests, production build, content validation, wording scan, and diff checks pass. Parsed built HTML verifies metadata on all six routes and exclusion of journal from the sitemap. Browser testing verified a typed draft through navigation and reload, save, move to trash, reload, restore with original text, contact page, and its metadata.

Limitations: local storage remains unencrypted and device/browser-specific. Multiple tabs can still overwrite each other's changes. Metadata generation does not prerender page body content. Trash has no expiry; browser-data clearing removes it. Draft recovery keeps one draft per browser profile.
