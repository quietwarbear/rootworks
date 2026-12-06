import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, AlertTriangle } from "lucide-react";
import { useFetch } from "@/lib/api";
import { useRegionNames } from "@/lib/regions";
import { PageHead } from "@/components/EntryBits";

const PARTS = ["Root", "Bark", "Leaf", "Herb", "Berry", "Resin"];

const Chip = ({ active, onClick, children, testid }) => (
  <button data-testid={testid} onClick={onClick} className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors duration-200 ${active ? "bg-rw-moss text-rw-bg border-rw-moss" : "border-rw-line text-rw-muted hover:border-rw-moss hover:text-rw-moss"}`}>
    {children}
  </button>
);

const PlantCard = ({ p, i }) => {
  const REGION_NAMES = useRegionNames();
  return (
  <Link to={`/library/${p.slug}`} data-testid={`plant-card-${p.slug}`} className="group flex flex-col bg-rw-paper border border-rw-line p-6 shadow-[0_4px_20px_rgba(45,74,62,0.05)] hover:shadow-[0_8px_28px_rgba(45,74,62,0.12)] hover:-translate-y-0.5 transition-[box-shadow,transform] duration-300 rw-rise" style={{ animationDelay: `${Math.min(i, 12) * 0.03}s` }}>
    <div className="flex items-start justify-between gap-3">
      <span className="rw-tag text-rw-subtle">{p.part}</span>
      {p.status === "draft" && <span className="rw-tag text-rw-clay">Draft</span>}
    </div>
    <h3 className="font-serif text-xl font-bold mt-3 group-hover:text-rw-moss transition-colors">{p.name}</h3>
    <p className="text-sm italic text-rw-subtle mt-1">{p.botanical_name}</p>
    <p className="text-sm text-rw-muted mt-3 line-clamp-1">Also: {p.other_names.join(", ")}</p>
    <div className="mt-auto pt-5 flex flex-wrap gap-1.5">
      {p.regions.map((r) => <span key={r} className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 bg-rw-mosslight text-rw-moss">{REGION_NAMES[r]}</span>)}
    </div>
    <p className="mt-4 flex items-center gap-1.5 text-xs text-rw-warntext"><AlertTriangle className="w-3.5 h-3.5" /> Safety note · {p.sources.length} source{p.sources.length > 1 ? "s" : ""}</p>
  </Link>
  );
};

export default function Library() {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [part, setPart] = useState("");
  const params = new URLSearchParams({ q, region, part }).toString();
  const { data, loading } = useFetch(`/plants?${params}`);
  const REGION_NAMES = useRegionNames();
  return (
    <>
      <PageHead tag="The library" title="Plants and roots">
        Search by name, other names or botanical name. Each entry tells how a plant was used as history, where it comes from, and what to be careful of.
      </PageHead>
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="sticky top-16 z-20 bg-rw-bg/90 backdrop-blur-md py-4 border-b border-rw-line space-y-3">
          <div className="relative max-w-xl">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-rw-subtle" />
            <input data-testid="plant-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a plant name, e.g. life everlasting, sang, Sambucus" className="w-full bg-rw-paper border border-rw-line rounded-full pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-rw-moss focus:ring-2 focus:ring-rw-moss/15 transition" />
          </div>
          <div data-testid="plant-filter-region" className="flex flex-wrap gap-2">
            <Chip active={!region} onClick={() => setRegion("")} testid="region-filter-all">All regions</Chip>
            {Object.entries(REGION_NAMES).map(([id, n]) => <Chip key={id} active={region === id} onClick={() => setRegion(id)} testid={`region-filter-${id}`}>{n}</Chip>)}
          </div>
          <div data-testid="plant-filter-part" className="flex flex-wrap gap-2">
            <Chip active={!part} onClick={() => setPart("")} testid="part-filter-all">Any part</Chip>
            {PARTS.map((p) => <Chip key={p} active={part === p} onClick={() => setPart(p)} testid={`part-filter-${p.toLowerCase()}`}>{p}</Chip>)}
          </div>
        </div>
        <p data-testid="plant-result-count" className="text-sm text-rw-subtle mt-6">{loading ? "Searching…" : `${data?.length || 0} entries`}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-4">
          {(data || []).map((p, i) => <PlantCard key={p.slug} p={p} i={i} />)}
        </div>
        {!loading && data?.length === 0 && <p data-testid="plant-empty-state" className="py-16 text-center text-rw-muted">No plants match that name. The library is searched by names only, never by symptom.</p>}
      </div>
    </>
  );
}
