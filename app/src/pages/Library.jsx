import { useState } from 'react';
import { Link } from 'react-router-dom';
import { plants, searchPlants } from '../lib/content.js';

export default function Library() {
  const [query, setQuery] = useState('');
  const results = searchPlants(plants, query);

  return (
    <section>
      <h1>Plant &amp; root library</h1>
      <p className="lede">
        Plants and roots with their traditional uses as history, the lineage they come from, their sources and a
        safety note.
      </p>

      {plants.length === 0 ? (
        <div className="empty">
          <h2>The first entries are being written</h2>
          <p>
            Our lead practitioner is writing the first entries now, each with its sources and safety note. Check back
            soon — and in the meantime, start recording your own family’s knowledge in the{' '}
            <Link to="/journal">journal</Link>.
          </p>
        </div>
      ) : (
        <>
          <label className="search">
            <span className="visually-hidden">Search the library</span>
            <input
              type="search"
              placeholder="Search by name, other name, region or lineage"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {results.length === 0 ? (
            <p>No plants match “{query}”.</p>
          ) : (
            <ul className="plant-list">
              {results.map((p) => (
                <li key={p.slug}>
                  <Link to={`/library/${p.slug}`}>
                    <strong>{p.name}</strong>
                    {p.botanicalName && <em> · {p.botanicalName}</em>}
                    {p.otherNames.length > 0 && <span className="also">Also: {p.otherNames.join(', ')}</span>}
                    {p.region && <span className="region">{p.region}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
