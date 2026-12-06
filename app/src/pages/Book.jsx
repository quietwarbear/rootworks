import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FIELDS, loadEntries } from '../lib/journal.js';
import { DISCLAIMER } from '../App.jsx';

export default function Book() {
  const [entries] = useState(() => loadEntries().filter(entry => !entry.deletedAt).sort((a, b) => (a.date || '').localeCompare(b.date || '')));
  const [name, setName] = useState('');
  const [dedication, setDedication] = useState('');
  return <section className="family-book">
    <div className="no-print">
      <h1>Your family book</h1>
      <p className="lede">Turn the saved entries on this device into a keepsake. Print it or choose Save as PDF in your browser’s print window.</p>
      <p>Drafts and Recently deleted entries are excluded. Nothing is uploaded. The cover details below last for this visit; save your PDF to keep them.</p>
      {entries.length ? <div className="entry-form">
        <label>Family name<input value={name} onChange={e => setName(e.target.value)} placeholder="Optional" /></label>
        <label>Dedication<textarea value={dedication} onChange={e => setDedication(e.target.value)} rows={3} placeholder="Who is this book for?" /></label>
        <button className="button" onClick={() => window.print()}>Print or save as PDF</button>
      </div> : <p className="empty">Your book starts with a saved story. <Link to="/journal">Open your family journal</Link>.</p>}
    </div>
    {entries.length > 0 && <div className="book-pages">
      <section className="book-page book-cover"><p className="eyebrow">A Rootworks family book</p><h2>{name.trim() ? `The ${name.trim()} family` : 'Our family'}</h2><p>What we remember, and who taught us</p>{dedication && <p className="book-text">{dedication}</p>}<p className="disclaimer">{DISCLAIMER}</p></section>
      <section className="book-page"><h2>Contents</h2><ol>{entries.map((entry, i) => <li key={entry.id}><a href={`#chapter-${i + 1}`}>{entry.title || 'Untitled'}</a></li>)}</ol></section>
      {entries.map((entry, i) => <article className="book-page" id={`chapter-${i + 1}`} key={entry.id}><p className="eyebrow">Chapter {i + 1}</p><h2>{entry.title || 'Untitled'}</h2>{entry.date && <p>Recorded {entry.date}</p>}{FIELDS.slice(2).map(field => entry[field.key] ? <div key={field.key}><h3>{field.label}</h3><p className="book-text">{entry[field.key]}</p></div> : null)}<p className="disclaimer">{DISCLAIMER}</p></article>)}
    </div>}
  </section>;
}
