import { Link, useSearchParams } from "react-router-dom";
import { useFetch } from "@/lib/api";
import { PageHead } from "@/components/EntryBits";

// Stylised, not to scale: the US South drawn as five cultural regions.
const SHAPES = {
  piedmont: { d: "M560 60 L700 40 L760 90 L740 170 L680 230 L600 250 L560 190 L540 120 Z", label: [650, 140] },
  appalachia: { d: "M330 110 L450 80 L545 105 L560 190 L520 230 L430 220 L360 200 L320 160 Z", label: [440, 160] },
  lowcountry: { d: "M600 255 L680 235 L705 290 L690 360 L650 440 L610 470 L585 400 L560 320 Z", label: [635, 350] },
  delta: { d: "M180 200 L320 170 L430 230 L520 240 L560 320 L560 380 L470 390 L360 370 L250 330 L190 280 Z", label: [380, 300] },
  louisiana: { d: "M150 300 L250 340 L310 380 L300 440 L240 480 L160 470 L120 420 L130 350 Z", label: [215, 410] },
};
const SHORT = { piedmont: "Piedmont", appalachia: "Afro-Appalachia", lowcountry: "Lowcountry", delta: "Delta & Black Belt", louisiana: "Creole Louisiana" };
const COLORS = { piedmont: "#6B7F5A", appalachia: "#4E6B5C", lowcountry: "#8A6B3F", delta: "#9C4221", louisiana: "#6E4B5E" };

const RegionMap = ({ active, onPick, regions }) => (
  <svg viewBox="80 20 720 480" className="w-full h-auto" role="img" aria-label="Map of rootwork regions">
    <path d="M700 40 C760 80 770 120 745 180 C720 240 715 300 700 360 C690 410 660 450 615 480" fill="none" stroke="#9AB0A6" strokeWidth="2" strokeDasharray="4 6" />
    <text x="760" y="320" className="fill-[#9AB0A6]" fontSize="11" fontFamily="JetBrains Mono" transform="rotate(80 760 320)">ATLANTIC</text>
    <text x="330" y="470" className="fill-[#9AB0A6]" fontSize="11" fontFamily="JetBrains Mono">GULF OF MEXICO</text>
    {Object.entries(SHAPES).map(([id, s]) => (
      <g key={id} data-testid={`map-region-${id}`} onClick={() => onPick(id)} className="rw-region">
        <path d={s.d} fill={COLORS[id]} opacity={!active || active === id ? 0.9 : 0.35} stroke="#F9F6EE" strokeWidth="3" strokeLinejoin="round" />
        <text x={s.label[0]} y={s.label[1]} textAnchor="middle" fontSize="13" fontFamily="Merriweather" fontWeight="700" fill="#F9F6EE" pointerEvents="none">
          {SHORT[id]}
        </text>
      </g>
    ))}
  </svg>
);

const RegionPanel = ({ region, notes, plants }) => (
  <div data-testid="map-region-panel" className="bg-rw-paper border border-rw-line p-7 rw-rise" key={region.id}>
    <span className="rw-tag" style={{ color: COLORS[region.id] }}>{region.states}</span>
    <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-2">{region.name}</h2>
    <p className="text-sm text-rw-muted leading-relaxed mt-3">{region.description}</p>
    <p className="rw-tag text-rw-subtle mt-7">Lineage notes</p>
    <div className="mt-2 space-y-2">
      {notes.map((n) => <Link key={n.slug} to={`/lineage/${n.slug}`} data-testid={`map-lineage-link-${n.slug}`} className="block font-serif font-bold hover:text-rw-clay transition-colors">{n.title} →</Link>)}
      {notes.length === 0 && <p className="text-sm text-rw-subtle">None yet.</p>}
    </div>
    <p className="rw-tag text-rw-subtle mt-7">Plants recorded here ({plants.length})</p>
    <div className="mt-3 flex flex-wrap gap-1.5">
      {plants.map((p) => <Link key={p.slug} to={`/library/${p.slug}`} data-testid={`map-plant-link-${p.slug}`} className="text-xs px-2.5 py-1 border border-rw-line hover:border-rw-moss hover:text-rw-moss transition-colors">{p.name}</Link>)}
    </div>
  </div>
);

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get("region") || "lowcountry";
  const { data: regions } = useFetch("/regions");
  const { data: notes } = useFetch("/lineage");
  const { data: plants } = useFetch(`/plants?region=${active}`);
  const region = regions?.find((r) => r.id === active);
  return (
    <>
      <PageHead tag="Lineage map" title="Practices by region">Choose a region to see its lineage notes and the plants recorded there. The map is drawn by culture, not by state lines.</PageHead>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-[1.4fr_1fr] gap-10 items-start">
        <div className="bg-[#EEF1EA] border border-rw-line p-4 sm:p-8"><RegionMap active={active} onPick={(id) => setParams({ region: id })} regions={regions} /></div>
        {region && <RegionPanel region={region} notes={(notes || []).filter((n) => n.region === active)} plants={plants || []} />}
      </div>
    </>
  );
}
