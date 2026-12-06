# Private review backups

No Railway plan upgrade is required. A separate private Railway bucket stores compressed, AES-256-GCM encrypted SQLite snapshots. Credentials and the encryption key are server environment variables, never Vite variables or public API responses.

The service checks every 60 seconds. Changed revision history triggers a consistent online SQLite backup; quiet days receive one daily snapshot. Each upload is downloaded, decrypted and checked against the source SHA-256 before being reported successful. Failures retry on the next check and log a generic warning; saves remain available. The maximum normal gap is about one minute plus upload time. Outages can extend it. Changes must be saved in the editor to be backed up.

Retention keeps the newest 100 verified snapshots plus the newest available snapshot from each day in the past 30 days. Only this backup system's matching keys under `rootworks/v1/` are eligible for cleanup, and cleanup starts only after a verified upload. Full snapshots include all records, revision history and published snapshots; backing up or restoring does not publish anything.

## Recovery

The owner-only recovery key file on the owner's Mac is `~/.config/rootworks/backup-recovery.json`. Preserve it separately from the service; without the key, encrypted backups cannot be restored. Do not put it in Git or send it to reviewers. Bucket credentials can be obtained with the authenticated Railway CLI; do not print or paste their output into chats.

With the six `BACKUP_*` environment variables configured in a trusted shell:

```sh
node restore-backup.js 'rootworks/v1/<snapshot>.rwbackup' /secure/path/new-review.sqlite
```

The command refuses to overwrite an existing file, decrypts and authenticates the archive, runs SQLite's integrity check and reports record/revision counts. It never replaces the live database. Before a production recovery, pause edits, preserve the current database, restore to a separate path, compare the expected entries/history, then deliberately switch the database and restart the service. Do not seed over the restored database.

`GET /api/editor/me` includes private backup health (`state`, `lastSuccessAt`, `pending`). No bucket names, object keys or credentials are returned. Runtime logs show successful verification timestamps or retry warnings. An independent Cloudflare monitor now emails hodari@ubuntu-village.org on sustained failures or missing checks, and sends recovery notices. See [monitor operation](../backup-monitor/README.md).

These copies survive loss of the application's mounted volume. They remain in the same Railway project/account, so they do not protect against deletion or loss of the entire account. The editor's full private export remains available for an additional copy outside Railway.

Storage is usage-based at $0.015/GB-month, rounded per Railway billing rules; API calls and bucket downloads are free, while service upload traffic incurs normal egress. See https://docs.railway.com/storage-buckets/billing. No paid plan upgrade or new subscription was selected.

## Verified deployment — December 5, 2026

The hosted service uploaded and read back its first encrypted snapshot at 5:22 PM Pacific. An independent download and restore passed SQLite integrity checks with 25 plants, six lineage notes, five regions and 36 history revisions. The published table remained empty. The encrypted object was 17,153 bytes, and an unauthenticated download returned HTTP 403. The live database was not replaced.
