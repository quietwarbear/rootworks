// Family journal lives only in this browser (IndexedDB). Nothing is sent to the server.
const DB = "rootworks-journal";
const STORE = "entries";

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(out?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const listEntries = async () =>
  ((await run("readonly", (s) => s.getAll())) || []).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
export const saveEntry = (entry) => run("readwrite", (s) => s.put(entry));
export const deleteEntry = (id) => run("readwrite", (s) => s.delete(id));

const blobToDataUrl = (blob) =>
  new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.readAsDataURL(blob);
  });

const dataUrlToBlob = async (url) => (await fetch(url)).blob();

export async function exportJournal(family) {
  const entries = await listEntries();
  const out = [];
  for (const e of entries) {
    const recordings = [];
    for (const rec of e.recordings || []) recordings.push({ ...rec, blob: undefined, data: await blobToDataUrl(rec.blob) });
    out.push({ ...e, recordings });
  }
  return new Blob([JSON.stringify({ app: "rootworks", version: 1, exported_at: new Date().toISOString(), family, entries: out }, null, 2)], { type: "application/json" });
}

export async function importJournal(file) {
  const parsed = JSON.parse(await file.text());
  if (parsed.app !== "rootworks" || !Array.isArray(parsed.entries)) throw new Error("This is not a Rootworks journal file");
  const existing = Object.fromEntries((await listEntries()).map((e) => [e.id, e]));
  let skipped = 0;
  for (const e of parsed.entries) {
    const mine = existing[e.id];
    if (mine && (mine.updated_at || mine.created_at) >= (e.updated_at || e.created_at)) { skipped++; continue; }
    const recordings = [];
    for (const rec of e.recordings || []) {
      const { data, ...rest } = rec;
      recordings.push({ ...rest, blob: await dataUrlToBlob(data) });
    }
    await saveEntry({ ...e, recordings });
  }
  return { count: parsed.entries.length - skipped, skipped, family: parsed.family };
}

const FAMILY_KEY = "rootworks-family";
export const getFamily = () => JSON.parse(localStorage.getItem(FAMILY_KEY) || '{"name":"","dedication":""}');
export const setFamily = (f) => localStorage.setItem(FAMILY_KEY, JSON.stringify(f));
