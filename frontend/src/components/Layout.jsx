import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";
import { Menu, X, ShieldAlert, Sprout, Moon, Sun } from "lucide-react";
import { useMe } from "@/lib/useMe";
import { useRootworksTheme, useClerkReady } from "@/lib/theme";

const ThemeToggle = ({ testid }) => {
  const { dark, toggle } = useRootworksTheme();
  return (
    <button data-testid={testid} onClick={toggle} aria-label={dark ? "Switch to light" : "Switch to dark"} className="w-9 h-9 grid place-items-center rounded-full border border-rw-line text-rw-muted hover:text-rw-moss hover:border-rw-moss transition-colors duration-200">
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
};

export const DISCLAIMER =
  "Rootworks shares cultural and historical information about Black American rootwork. It is not medical advice and makes no health claims. It is cultural, not religious instruction.";

export const DisclaimerBanner = () => (
  <div data-testid="global-disclaimer-banner" className="no-print bg-rw-moss text-rw-bg">
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-2 flex items-start gap-2 text-xs sm:text-[13px] leading-snug">
      <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-[#E8C77A]" />
      <span><strong className="font-semibold">Cultural and historical information, not medical advice.</strong>{" "}Never use a plant in place of care from a doctor.</span>
    </div>
  </div>
);

const LINKS = [
  ["/library", "Library", "nav-link-library"],
  ["/lineage", "Lineage", "nav-link-lineage"],
  ["/map", "Map", "nav-link-map"],
  ["/journal", "Family Journal", "nav-link-journal"],
  ["/book", "Family Book", "nav-link-book"],
];

const navCls = ({ isActive }) =>
  `text-sm font-medium transition-colors duration-200 px-1 py-1 border-b-2 ${isActive ? "border-rw-clay text-rw-ink" : "border-transparent text-rw-muted hover:text-rw-moss"}`;

const Header = () => {
  const [open, setOpen] = useState(false);
  const me = useMe();
  const ready = useClerkReady();
  return (
    <header className="no-print sticky top-0 z-30 bg-rw-bg/85 backdrop-blur-md border-b border-rw-line">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" data-testid="nav-home-link" className="flex items-center gap-2.5 group">
          <span className="w-8 h-8 rounded-full bg-rw-moss text-rw-bg grid place-items-center transition-transform duration-300 group-hover:rotate-12"><Sprout className="w-4 h-4" /></span>
          <span className="font-serif font-black text-xl tracking-tight">Rootworks</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          {LINKS.map(([to, label, id]) => <NavLink key={to} to={to} data-testid={id} className={navCls}>{label}</NavLink>)}
          {me?.role === "admin" && <NavLink to="/editor" data-testid="nav-link-editor" className={navCls}>Editor</NavLink>}
          <ThemeToggle testid="theme-toggle" />
          {ready && <Show when="signed-in"><UserButton /></Show>}
        </nav>
        <div className="md:hidden flex items-center gap-2"><ThemeToggle testid="theme-toggle-mobile" />
        <button data-testid="nav-mobile-toggle" className="p-2" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button></div>
      </div>
      {open && (
        <nav className="md:hidden border-t border-rw-line bg-rw-paper px-5 py-4 flex flex-col gap-3">
          {LINKS.map(([to, label, id]) => <NavLink key={to} to={to} data-testid={`m-${id}`} onClick={() => setOpen(false)} className={navCls}>{label}</NavLink>)}
          {me?.role === "admin" && <NavLink to="/editor" onClick={() => setOpen(false)} className={navCls}>Editor</NavLink>}
        </nav>
      )}
    </header>
  );
};

const Footer = () => (
  <footer className="no-print relative z-10 mt-24 border-t border-rw-line bg-rw-surface">
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid md:grid-cols-[2fr_1fr] gap-10">
      <div>
        <p className="font-serif text-lg font-bold mb-3">Rootworks</p>
        <p data-testid="footer-disclaimer" className="text-sm text-rw-muted leading-relaxed max-w-xl">{DISCLAIMER} Every library entry carries at least one source and a safety note. Rootworks does not sell herbs and never matches a plant to a symptom.</p>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <span className="rw-tag text-rw-subtle mb-1">Archive</span>
        <Link to="/about" data-testid="footer-about-link" className="hover:text-rw-clay transition-colors">Our two rules</Link>
        <Link to="/privacy" data-testid="footer-privacy-link" className="hover:text-rw-clay transition-colors">Privacy</Link>
        <Link to="/sign-in" data-testid="footer-editor-signin-link" className="hover:text-rw-clay transition-colors">Editor sign in</Link>
      </div>
    </div>
  </footer>
);

export default function Layout() {
  return (
    <div className="rw-grain">
      <DisclaimerBanner />
      <Header />
      <main className="relative z-10"><Outlet /></main>
      <Footer />
    </div>
  );
}
