import { randomBytes } from 'node:crypto';
import { DatabaseSync, backup } from 'node:sqlite';
export function createStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS recovery_keys (user_id TEXT PRIMARY KEY, key TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL, slug TEXT NOT NULL, data TEXT NOT NULL, revision INTEGER NOT NULL, PRIMARY KEY(kind,slug));
    CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY, kind TEXT, slug TEXT, revision INTEGER, actor TEXT, at TEXT, data TEXT);
    CREATE INDEX IF NOT EXISTS history_entry_revision ON history(kind,slug,revision);
    CREATE TABLE IF NOT EXISTS published (kind TEXT NOT NULL, slug TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,slug));`);
  const unpack = row => row ? {...JSON.parse(row.data), revision: row.revision} : null;
  return {
    revision: () => db.prepare('SELECT COALESCE(MAX(id),0) + (SELECT COUNT(*) FROM recovery_keys) AS revision FROM history').get().revision,
    recoveryKey(userId) {
      db.prepare('INSERT OR IGNORE INTO recovery_keys(user_id,key) VALUES (?,?)').run(userId,randomBytes(32).toString('base64'));
      return db.prepare('SELECT key FROM recovery_keys WHERE user_id=?').get(userId).key;
    },
    snapshot: path => backup(db,path),
    list: kind => db.prepare('SELECT * FROM records WHERE kind=? ORDER BY slug').all(kind).map(unpack),
    get: (kind, slug) => unpack(db.prepare('SELECT * FROM records WHERE kind=? AND slug=?').get(kind,slug)),
    history: (kind,slug,before=Number.MAX_SAFE_INTEGER) => db.prepare('SELECT revision,actor,at FROM history WHERE kind=? AND slug=? AND revision<? ORDER BY revision DESC LIMIT 50').all(kind,slug,before),
    version: (kind,slug,revision) => unpack(db.prepare('SELECT data,revision FROM history WHERE kind=? AND slug=? AND revision=?').get(kind,slug,revision)),
    publicList: kind => db.prepare('SELECT data FROM published WHERE kind=? ORDER BY slug').all(kind).map(x => JSON.parse(x.data)),
    save(kind, data, revision, actor) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const old = db.prepare('SELECT revision FROM records WHERE kind=? AND slug=?').get(kind,data.slug);
        if ((old?.revision || 0) !== revision) throw Object.assign(new Error('Another edit was saved. Reload the entry before saving again; your text remains in the form.'), {status:409});
        const next = revision + 1, at = new Date().toISOString();
        const saved = {...data, updatedAt:at, updatedBy:actor};
        db.prepare('INSERT INTO records VALUES (?,?,?,?) ON CONFLICT(kind,slug) DO UPDATE SET data=excluded.data,revision=excluded.revision').run(kind,data.slug,JSON.stringify(saved),next);
        db.prepare('INSERT INTO history(kind,slug,revision,actor,at,data) VALUES (?,?,?,?,?,?)').run(kind,data.slug,next,actor,at,JSON.stringify(saved));
        db.exec('COMMIT');
        return {...saved, revision:next};
      } catch(e) { db.exec('ROLLBACK'); throw e; }
    },
    close: () => db.close(),
  };
}
