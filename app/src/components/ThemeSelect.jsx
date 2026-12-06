import { useEffect, useState } from 'react';

export default function ThemeSelect() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('rootworks-theme');
      return ['light', 'dark'].includes(saved) ? saved : 'system';
    } catch { return 'system'; }
  });
  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('rootworks-theme', theme); } catch { /* Selection still works for this visit. */ }
  }, [theme]);
  return <label className="theme-select">Appearance <select value={theme} onChange={e => setTheme(e.target.value)}><option value="system">Device setting</option><option value="light">Light</option><option value="dark">Dark</option></select></label>;
}
