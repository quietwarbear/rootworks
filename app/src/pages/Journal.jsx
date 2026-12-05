import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FIELDS,
  download,
  emptyEntry,
  loadEntries,
  mergeEntries,
  parseImport,
  saveEntries,
  storageAvailable,
  toMarkdown,
} from '../lib/journal.js';

export default function Journal() {
  const [entries, setEntries] = useState(() => loadEntries());
  const [draft, setDraft] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [message, setMessage] = useState('');
  const persistent = useMemo(() => storageAvailable(), []);
  const fileInput = useRef(null);

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  const sorted = [...entries].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  function save(e) {
    e.preventDefault();
    if (!draft.title.trim() && !draft.practice.trim() && !draft.story.trim()) {
      setMessage('Add a title, what was done, or the story before saving.');
      return;
    }
    setEntries((list) => {
      const exists = list.some((x) => x.id === draft.id);
      return exists ? list.map((x) => (x.id === draft.id ? draft : x)) : [...list, draft];
    });
    setDraft(null);
    setMessage('Saved on this device.');
  }

  function remove(id) {
    setEntries((list) => list.filter((x) => x.id !== id));
    setConfirmDelete(null);
    setMessage('Entry deleted.');
  }

  async function importFile(ev) {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const incoming = parseImport(await file.text());
      setEntries((list) => mergeEntries(list, incoming));
      setMessage(`Imported ${incoming.length} ${incoming.length === 1 ? 'entry' : 'entries'}.`);
    } catch (err) {
      setMessage(err.message || 'That file could not be read.');
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <section className="journal">
      <h1>Family keeping journal</h1>
      <p className="lede">
        Record what your family did, who taught it and the stories behind it. Your journal is stored only in this
        browser on this device — Rootworks never sees it. Export it to keep a copy.
      </p>

      {!persistent && (
        <p className="warning" role="alert">
          This browser isn’t letting Rootworks save (private browsing or blocked storage). You can still write, but
          entries will be lost when you close the page — export before you leave.
        </p>
      )}

      <div className="toolbar">
        <button className="button" onClick={() => { setDraft(emptyEntry()); setMessage(''); }} disabled={!!draft}>
          New entry
        </button>
        <button
          className="button secondary"
          disabled={!entries.length}
          onClick={() => download(`rootworks-journal-${stamp}.md`, toMarkdown(sorted), 'text/markdown')}
        >
          Export as text
        </button>
        <button
          className="button secondary"
          disabled={!entries.length}
          onClick={() =>
            download(
              `rootworks-journal-${stamp}.json`,
              JSON.stringify({ app: 'rootworks', version: 1, entries }, null, 2),
              'application/json',
            )
          }
        >
          Export backup
        </button>
        <button className="button secondary" onClick={() => fileInput.current?.click()}>
          Import backup
        </button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importFile} />
      </div>

      <p className="status" role="status" aria-live="polite">{message}</p>

      {draft && (
        <form className="entry-form" onSubmit={save}>
          {FIELDS.map((f) => (
            <label key={f.key}>
              <span>{f.label}</span>
              {f.multiline ? (
                <textarea
                  rows={4}
                  value={draft[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                />
              ) : (
                <input
                  type={f.type || 'text'}
                  value={draft[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                />
              )}
            </label>
          ))}
          <div className="toolbar">
            <button type="submit" className="button">Save entry</button>
            <button type="button" className="button secondary" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}

      {sorted.length === 0 && !draft ? (
        <div className="empty">
          <h2>Your journal is empty</h2>
          <p>Start with one thing you remember: a plant someone in your family used, who showed you, and what it meant.</p>
        </div>
      ) : (
        <ol className="entries">
          {sorted.map((e) => (
            <li key={e.id} className="entry">
              <header>
                <h2>{e.title || 'Untitled'}</h2>
                {e.date && <time dateTime={e.date}>{e.date}</time>}
              </header>
              {FIELDS.slice(2).map((f) =>
                e[f.key] ? (
                  <p key={f.key}>
                    <strong>{f.label}:</strong> {e[f.key]}
                  </p>
                ) : null,
              )}
              <div className="toolbar">
                <button className="link" onClick={() => { setDraft({ ...e }); setMessage(''); }}>Edit</button>
                {confirmDelete === e.id ? (
                  <>
                    <span>Delete this entry for good?</span>
                    <button className="link danger" onClick={() => remove(e.id)}>Yes, delete</button>
                    <button className="link" onClick={() => setConfirmDelete(null)}>Keep it</button>
                  </>
                ) : (
                  <button className="link" onClick={() => setConfirmDelete(e.id)}>Delete</button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
