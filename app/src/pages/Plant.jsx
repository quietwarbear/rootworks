import { Link, useParams } from 'react-router-dom';
import { plants } from '../lib/content.js';
import Prose from '../components/Prose.jsx';
import Sources from '../components/Sources.jsx';
import NotFound from './NotFound.jsx';

const SAFETY = [
  ['toxicity', 'Toxicity'],
  ['interactions', 'Interactions with medicines'],
  ['pregnancy', 'Pregnancy'],
];

export default function Plant() {
  const { slug } = useParams();
  const plant = plants.find((p) => p.slug === slug);
  if (!plant) return <NotFound />;

  const s = plant.sections;
  const safetyRows = SAFETY.filter(([k]) => plant.safety[k]);

  return (
    <article className="plant">
      <p><Link to="/library">← Library</Link></p>
      <h1>{plant.name}</h1>
      {plant.botanicalName && <p className="botanical"><em>{plant.botanicalName}</em></p>}
      {plant.otherNames.length > 0 && <p className="also">Also called {plant.otherNames.join(', ')}</p>}

      <aside className="safety" aria-label="Safety note">
        <h2>Safety note</h2>
        {safetyRows.length ? (
          <dl>
            {safetyRows.map(([k, label]) => (
              <div key={k}>
                <dt>{label}</dt>
                <dd>{plant.safety[k]}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>No safety information has been recorded for this entry yet. Do not take any plant without a doctor’s advice.</p>
        )}
        <Sources sources={plant.safety.sources} />
      </aside>

      {s['traditional uses'] && (
        <section>
          <h2>Traditional uses</h2>
          <Prose text={s['traditional uses']} />
        </section>
      )}

      {(s.lineage || plant.region || plant.lineage) && (
        <section>
          <h2>Lineage</h2>
          {(plant.region || plant.lineage) && (
            <p className="meta">{[plant.region, plant.lineage].filter(Boolean).join(' · ')}</p>
          )}
          <Prose text={s.lineage} />
        </section>
      )}

      <section>
        <h2>Sources</h2>
        <Sources sources={plant.sources} />
      </section>
    </article>
  );
}
