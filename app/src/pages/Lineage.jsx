import { Link } from 'react-router-dom';
import { lineage, plants } from '../lib/content.js';
import Prose from '../components/Prose.jsx';
import Sources from '../components/Sources.jsx';

export default function Lineage() {
  const byRegion = plants.reduce((acc, p) => {
    if (p.region) (acc[p.region] ||= []).push(p);
    return acc;
  }, {});

  return (
    <section>
      <h1>Lineage notes</h1>
      <p className="lede">
        Rootwork is not one thing. It was carried by particular families, in particular places. These notes say where
        each practice comes from and who kept it.
      </p>

      {lineage.length === 0 ? (
        <div className="empty">
          <h2>The first notes are being written</h2>
          <p>Each note will credit the regions, communities and elders a practice belongs to — elders by name only with their agreement.</p>
          <p>Begin with the people and places you remember in your own <Link to="/journal">family journal</Link>.</p>
        </div>
      ) : (
        lineage.map((n) => (
          <article key={n.slug} className="lineage-note" id={n.slug}>
            <h2>{n.title}</h2>
            {n.region && <p className="meta">{n.region}</p>}
            <Prose text={n.body} />
            {n.keepers.length > 0 && <p><strong>Keepers:</strong> {n.keepers.join(', ')}</p>}
            {(byRegion[n.region] || []).length > 0 && (
              <p>
                <strong>Plants from this lineage:</strong>{' '}
                {byRegion[n.region].map((p, i) => (
                  <span key={p.slug}>
                    {i > 0 && ', '}
                    <Link to={`/library/${p.slug}`}>{p.name}</Link>
                  </span>
                ))}
              </p>
            )}
            <Sources sources={n.sources} />
          </article>
        ))
      )}
    </section>
  );
}
