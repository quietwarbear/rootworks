// The family journal lives only in this browser. Nothing is sent to a server.
export const STORAGE_KEY = 'rootworks.journal.v1';

export const DRAFT_KEY = 'rootworks.journal.draft.v1';
let memoryFallback = [];
let draftFallback;

export function loadDraft() {
  if (draftFallback !== undefined) return draftFallback;
  try {
    const raw = JSON.parse(window.localStorage.getItem(DRAFT_KEY));
    if (!raw || typeof raw.id !== 'string') return null;
    const clean = { id: raw.id };
    for (const field of FIELDS) clean[field.key] = typeof raw[field.key] === 'string' ? raw[field.key] : '';
    return clean;
  } catch { return null; }
}

export function saveDraft(draft) {
  if (draft) draftFallback = draft;
  try {
    if (draft) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else window.localStorage.removeItem(DRAFT_KEY);
    draftFallback = draft;
    return true;
  } catch { return false; }
}

export function moveToTrash(entries, id) {
  return entries.map(entry => entry.id === id ? { ...entry, deletedAt: new Date().toISOString() } : entry);
}

export function restoreEntry(entries, id) {
  return entries.map(entry => {
    if (entry.id !== id) return entry;
    const { deletedAt, ...restored } = entry;
    return restored;
  });
}

export function storageAvailable() {
  try {
    const k = '__rootworks_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function loadEntries() {
  let raw;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryFallback; // storage blocked: keep what was written this session
  }
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Unreadable data: set it aside instead of letting the next save overwrite it.
    try {
      window.localStorage.setItem(`${STORAGE_KEY}.unreadable.${Date.now()}`, raw);
    } catch {
      /* nothing more we can do */
    }
    return [];
  }
}

export function saveEntries(entries) {
  memoryFallback = entries;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const FIELDS = [
  { key: 'title', label: 'Title', placeholder: 'What you want to remember' },
  { key: 'date', label: 'When', type: 'date' },
  { key: 'plants', label: 'Plants and roots', placeholder: 'Which plants or roots were part of it' },
  { key: 'taughtBy', label: 'Who taught it', placeholder: 'A grandmother, an aunt, a neighbor…' },
  { key: 'practice', label: 'What was done', multiline: true, placeholder: 'How it was gathered, prepared and used, in your family’s words' },
  { key: 'relation', label: 'How you are related', placeholder: 'Grandmother, uncle, neighbor…' },
  { key: 'place', label: 'Where', placeholder: 'A town, region, or family home' },
  { key: 'period', label: 'When the memory happened', placeholder: 'Summers in the 1960s, or an approximate year' },
  { key: 'story', label: 'The story behind it', multiline: true, placeholder: 'Where it came from, what it meant, what you remember' },
];

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function emptyEntry() {
  return { id: newId(), ...Object.fromEntries(FIELDS.map(field => [field.key, field.key === 'date' ? localDate() : ''])) };
}

export function toMarkdown(entries) {
  const lines = ['# My Rootworks family journal', ''];
  for (const e of entries) {
    lines.push(`## ${e.title || 'Untitled'}`);
    if (e.date) lines.push(`*${e.date}*`);
    lines.push('');
    for (const f of FIELDS.slice(2)) {
      if (e[f.key]) lines.push(`**${f.label}:** ${e[f.key]}`, '');
    }
  }
  return lines.join('\n');
}

// Accepts a previously exported JSON file. Unknown fields are dropped.
export function parseImport(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data?.entries;
  if (!Array.isArray(list)) throw new Error('This file is not a Rootworks journal export.');
  return list
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      if (Array.isArray(e.recordings) && e.recordings.length) throw new Error('This backup contains voice recordings that this version cannot import. Keep the original file; no entries were imported.');
      const clean = emptyEntry();
      // Preserve text-only exports from the alternate application without replacing our storage format.
      for (const [oldKey, key] of Object.entries({ taught_by: 'taughtBy', plant: 'plants', when: 'period' })) {
        if (typeof e[oldKey] === 'string') clean[key] = e[oldKey];
      }
      if (typeof e.when === 'string' && typeof e.date !== 'string') clean.date = '';

      for (const f of FIELDS) if (typeof e[f.key] === 'string') clean[f.key] = e[f.key];
      if (typeof e.id === 'string') clean.id = e.id;
      if (typeof e.deletedAt === 'string' && e.deletedAt) clean.deletedAt = e.deletedAt;
      return clean;
    });
}

export function mergeEntries(existing, incoming) {
  const ids = new Set(existing.map((e) => e.id));
  return [...existing, ...incoming.filter((e) => {
    if (ids.has(e.id)) return false;
    ids.add(e.id);
    return true;
  })];
}

export function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
