import { lazy, Suspense, useState } from 'react';
import MapPage from './pages/Map.jsx';
const Editor = lazy(() => import('./pages/Editor.jsx'));
import AccountStatus from './components/AccountStatus.jsx';
import ThemeSelect from './components/ThemeSelect.jsx';
import Book from './pages/Book.jsx';
import Privacy from './pages/Privacy.jsx';
import { Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import PageMetadata from './components/PageMetadata.jsx';
import History from './pages/History.jsx';
import Home from './pages/Home.jsx';
import Library from './pages/Library.jsx';
import Plant from './pages/Plant.jsx';
import Lineage from './pages/Lineage.jsx';
import Journal from './pages/Journal.jsx';
import Contact from './pages/Contact.jsx';
import About from './pages/About.jsx';
import NotFound from './pages/NotFound.jsx';

export const DISCLAIMER =
  'This is cultural and historical information, not medical advice. For any health concern, see a doctor.';

export default function App() {
  const [movement,setMovement] = useState(() => {
    try { return localStorage.getItem('rootworks-botanical-movement') !== 'off'; }
    catch { return true; }
  });
  const toggleMovement = () => {
    const next = !movement;
    setMovement(next);
    try { localStorage.setItem('rootworks-botanical-movement', next ? 'on' : 'off'); }
    catch { /* The setting still works for this visit. */ }
  };
  const { pathname } = useLocation();
  const privateEditor = /^\/editor(?:\/|$)/.test(pathname);
  return (
    <>
    {!privateEditor && <div className="botanical-background" data-movement={movement ? 'on' : 'off'} aria-hidden="true" />}
    <div className="shell">
      <PageMetadata />
      <a className="skip" href="#main">Skip to content</a>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="Rootworks home">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>Rootworks</span>
        </Link>
        <nav aria-label="Main">
          <NavLink to="/library">Library</NavLink>
          <NavLink to="/lineage">Lineage</NavLink>
          <NavLink to="/history">History</NavLink>
          <NavLink to="/map">Map</NavLink>
          <NavLink to="/journal">Journal</NavLink>
          <NavLink to="/book">Family book</NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
        <div className="appearance-controls">
          <ThemeSelect />
          {!privateEditor && <button type="button" className="movement-toggle" aria-pressed={movement} onClick={toggleMovement} title="Turn leaf movement on or off. Your device’s reduced-motion setting is always respected.">Botanical movement: {movement ? 'On' : 'Off'}</button>}
        </div>
      </header>
      <AccountStatus />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:slug" element={<Plant />} />
          <Route path="/lineage" element={<Lineage />} />
          <Route path="/history" element={<History />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/about" element={<About />} />
          <Route path="/book" element={<Book />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/editor/*" element={<Suspense fallback={<p>Loading private review…</p>}><Editor /></Suspense>} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <p className="disclaimer">{DISCLAIMER}</p>
        <p><Link to="/contact">Contact &amp; corrections</Link> · <Link to="/privacy">Journal privacy</Link> · <Link to="/editor">Private review</Link></p>
        <p className="fine">Rootworks · a cultural heritage project · Ubuntu Markets LLC</p>
      </footer>
    </div>
    </>
  );
}
