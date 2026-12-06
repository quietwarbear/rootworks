import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  FIELDS,
  download,
  emptyEntry,
  loadEntries,
  loadDraft,
  saveDraft,
  moveToTrash,
  restoreEntry,
  localDate,
  mergeEntries,
  parseImport,
  saveEntries,
  storageAvailable,
  toMarkdown,
} from '../lib/journal.js';

export default function Journal() {
  const [entries, setEntries] = useState(() => loadEntries());
  const [draft, setDraft] = useState(() => loadDraft());
  const [draftPersistent, setDraftPersistent] = useState(true);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [message, setMessage] = useState('');
  const [persistent, setPersistent] = useState(() => storageAvailable());
  const fileInput = useRef(null);

  useEffect(() => {
    if (!draft || draftPersistent) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft, draftPersistent]);

  function persist(next, success) {
    const saved = saveEntries(next);
    setEntries(next);
    setPersistent(saved);
    setMessage(saved ? success : 'Not saved to this device. Export a backup now to keep these entries.');
    return saved;
  }

  function updateDraft(next) {
    const saved = saveDraft(next);
    if (next || saved) setDraft(next);
    setDraftPersistent(saved);
    setConfirmDiscard(false);
    if (!next && !saved) setMessage('The recovery draft could not be cleared. It is still shown here; try again when browser storage is available.');
    return saved;
  }

  const trash = entries.filter(entry => entry.deletedAt);
  const sorted = entries.filter(entry => !entry.deletedAt).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  function save(e) {
    e.preventDefault();
    if (!draft.title.trim() && !draft.practice.trim() && !draft.story.trim()) {
      setMessage('Add a title, what was done, or the story before saving.');
      return;
    }
    const exists = entries.some((x) => x.id === draft.id);
    const saved = persist(exists ? entries.map((x) => (x.id === draft.id ? draft : x)) : [...entries, draft], 'Saved on this device.');
    if (saved) {
      if (!updateDraft(null)) setMessage('Entry saved. The recovery draft could not be cleared; it remains open.');
    }
  }

  function remove(id) {
    persist(moveToTrash(entries, id), 'Moved to Recently deleted. You can restore it below.');
  }

  async function importFile(ev) {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const incoming = parseImport(await file.text());
      const merged = mergeEntries(entries, incoming);
      const added = merged.length - entries.length;
      persist(merged, `Imported ${added} new ${added === 1 ? 'entry' : 'entries'}. Existing entries were kept.`);
    } catch (err) {
      setMessage(err.message || 'That file could not be read.');
    }
  }

  const stamp = localDate();

  return (
    <section className="journal">
      <h1>Family keeping journal</h1>
      <p className="lede">
        Record what your family did, who taught it and the stories behind it. Your journal is stored only in this
        browser on this device — Rootworks never sees it. Export it to keep a copy.
      </p>

      <p className="privacy-note">No account needed. This journal is not encrypted: anyone using this browser profile may be able to read it. Clearing browser data can erase it. Keep a backup somewhere you trust.</p>

      {!persistent && (
        <p className="warning" role="alert">
          This browser isn’t letting Rootworks save (private browsing or blocked storage). You can still write, but
          entries will be lost when you close the page — export before you leave.
        </p>
      )}

      <p><Link to="/book">Make a family book</Link> · <Link to="/privacy">How your journal is stored</Link></p>

      <div className="toolbar">
        <button className="button" onClick={() => { updateDraft(emptyEntry()); setMessage(''); }} disabled={!!draft}>
          New entry
        </button>
        <button
          className="button secondary"
          disabled={!sorted.length}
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
          <p role="status">{draftPersistent ? 'Your draft is kept on this device as you write. Return here to continue.' : 'Draft recovery could not be saved. Download your draft before leaving.'}</p>
          <button type="button" className="button secondary" onClick={() => download(`rootworks-draft-${stamp}.json`, JSON.stringify({ app: 'rootworks', version: 1, entries: [draft] }, null, 2), 'application/json')}>Download draft</button>
          {FIELDS.map((f) => (
            <label key={f.key}>
              <span>{f.label}</span>
              {f.multiline ? (
                <textarea
                  rows={4}
                  value={draft[f.key] || ''}
                  placeholder={f.placeholder}
                  onChange={(e) => updateDraft({ ...draft, [f.key]: e.target.value })}
                />
              ) : (
                <input
                  type={f.type || 'text'}
                  value={draft[f.key] || ''}
                  placeholder={f.placeholder}
                  onChange={(e) => updateDraft({ ...draft, [f.key]: e.target.value })}
                />
              )}
            </label>
          ))}
          <div className="toolbar">
            <button type="submit" className="button">Save entry</button>
            <button type="button" className="button secondary" onClick={() => setConfirmDiscard(true)}>Discard draft</button>
            {confirmDiscard && <span>Discard this draft? <button type="button" className="link" onClick={() => updateDraft(null)}>Yes, discard draft</button> <button type="button" className="link" onClick={() => setConfirmDiscard(false)}>Keep writing</button></span>}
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
                <button className="link" disabled={!!draft} onClick={() => { updateDraft({ ...e }); setMessage(''); }}>Edit</button>
                <button className="link" disabled={!!draft} onClick={() => remove(e.id)}>Move to trash</button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <section aria-labelledby="trash-heading" className="empty">
        <h2 id="trash-heading">Recently deleted ({trash.length})</h2>
        <p>Entries stay here until you restore them. They are included in backups. Clearing browser data also clears this list.</p>
        {trash.map(entry => <div key={entry.id} className="toolbar"><span>{entry.title || 'Untitled'}</span><button className="button secondary" disabled={!!draft} onClick={() => persist(restoreEntry(entries, entry.id), 'Entry restored.')}>Restore {entry.title || 'Untitled'}</button></div>)}
      </section>
    </section>
  );
}
