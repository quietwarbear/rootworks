import { Link } from 'react-router-dom';
import { plants, lineage } from '../lib/content.js';

export default function Home() {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Black American rootwork · a healing cultural practice</p>
        <h1>Learn it. Keep it. Pass it on.</h1>
        <p className="lede">
          Rootworks gathers the plant knowledge our families carried — the roots and leaves, how they were
          traditionally used, where each practice comes from and who kept it — and gives you a private place to
          record your own family’s ways before they’re lost.
        </p>
        <div className="actions">
          <Link className="button" to="/journal">Start your family journal</Link>
          <Link className="button secondary" to="/library">Explore the library</Link>
        </div>
      </section>

      <section className="cards">
        <Link to="/library" className="card">
          <h2>Plant &amp; root library</h2>
          <p>Each plant with its other names, its documented traditional uses as history, its lineage, its sources and a safety note.</p>
          <span className="count">{plants.length ? `${plants.length} ${plants.length === 1 ? 'entry' : 'entries'}` : 'First entries in progress'}</span>
        </Link>
        <Link to="/lineage" className="card">
          <h2>Lineage notes</h2>
          <p>Where each practice comes from — credited to the regions, communities and elders it belongs to.</p>
          <span className="count">{lineage.length ? `${lineage.length} ${lineage.length === 1 ? 'note' : 'notes'}` : 'First notes in progress'}</span>
        </Link>
        <Link to="/journal" className="card">
          <h2>Family keeping journal</h2>
          <p>Write down what your family did, who taught it and the stories behind it. It stays on your device, and you can export it any time.</p>
          <span className="count">Private by default</span>
        </Link>
      </section>

      <section className="principles">
        <h2>How we hold this knowledge</h2>
        <ul>
          <li><strong>Cultural, not religious.</strong> This is heritage: plants, people and places.</li>
          <li><strong>History, not health claims.</strong> We record how plants have been traditionally used, with a source. We never tell you what to take.</li>
          <li><strong>Credit where it belongs.</strong> Every entry names where it comes from. Elders are named only with their agreement.</li>
          <li><strong>Safety first.</strong> Every plant carries a safety note.</li>
        </ul>
      </section>
    </>
  );
}
