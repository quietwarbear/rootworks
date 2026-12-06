# Rootworks backup email monitor

An independent Cloudflare Worker checks the Railway review service every five minutes and emails **hodari@ubuntu-village.org** through the verified `auth.ubuntu-markets.org` sending domain. No personal email address is used. No new paid plan was selected.

## What triggers an alert

- Service unreachable, invalid status response, or backups disabled.
- Scheduler heartbeat older than three minutes.
- Backup upload or verification is retrying.
- No verified backup in 26 hours, including quiet days.
- Saved edits remain pending and the last verified snapshot is older than ten minutes.

A problem must be observed twice, at least five minutes apart. This avoids emails for brief deployments or an ordinary save waiting for its next snapshot. Typical outage detection is five to ten minutes; scheduler and pending-edit thresholds can add delay. Persistent incidents get at most one reminder per 24 hours. A healthy check sends one recovery notice after an alerted incident. Email requests use persisted idempotency keys and retry on later checks if sending fails.

## Privacy and credentials

The Railway `/api/monitor/backup` endpoint requires a separate read-only bearer token and returns only backup health. That token cannot read or change draft records. Cloudflare has the monitor token and a Resend sending-only key restricted to the verified sending domain; it has no database, bucket, decryption or Clerk credentials. Emails contain operational status and recovery instructions, not draft text. Public Worker routes return 401.

Secrets are stored using Railway variables and Wrangler secrets. An owner-only setup/recovery copy is at `~/.config/rootworks/alert-credentials.json` on the owner's Mac. Never commit or share it. The canonical recipient and sender are in `wrangler.jsonc`.

## Operation and verification

- `npm test` covers stale heartbeat, failed uploads, overdue backups, pending edits, transient recovery, duplicate suppression, daily reminders and email retry idempotency.
- `npm run deploy` deploys the Worker and its cron schedule. `npx wrangler deploy --dry-run` validates packaging.
- Authenticated `POST /check` performs a normal health check; `GET /status` reads the saved monitor state.
- Authenticated `POST /test` sends a clearly labelled setup test with a stable idempotency key. It does not alter drafts, backups, or failure state.
- Worker logs record each check's health and whether an email was accepted. Resend delivery events establish delivery separately from API acceptance.
- The monitor does not depend on Railway being available. Cloudflare or Resend outages can still delay alerts; no system can guarantee email delivery during every provider outage.

Endpoint: `https://rootworks-backup-monitor.ubuntu-village.workers.dev`

## Setup verification — December 5, 2026

The live monitor successfully read the hosted service's current heartbeat and verified-backup timestamp. Both unauthenticated status endpoints returned 401. Resend reported the labelled setup-test email **delivered** to hodari@ubuntu-village.org. Failure and recovery scenarios were tested with fixtures; the live review service and Shy's records were not deliberately disrupted. The five-minute Cloudflare cron trigger is deployed.
