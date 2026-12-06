import { Link, useSearchParams } from "react-router-dom";
import { Compass, ArrowLeft, ArrowRight, X } from "lucide-react";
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
      <g key={id} data-testid={`map-region-${id}`} onClick={() => onPick(id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(id))} tabIndex={0} role="button" aria-label={SHORT[id]} aria-pressed={active === id} className="rw-region focus:outline-none [&:focus-visible>path]:stroke-[#B8860B]">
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

// Guided order: from the coast where many arrived, inland, then down the river to New Orleans.
const TOUR = ["lowcountry", "piedmont", "appalachia", "delta", "louisiana"];

const TourCard = ({ step, region, notes, onStep, onEnd }) => {
  return (
    <div data-testid="map-tour-card" className="bg-rw-moss text-rw-bg p-7 rw-rise" key={step}>
      <div className="flex items-center justify-between">
        <span className="rw-tag opacity-80">Stop {step + 1} of {TOUR.length}</span>
        <button data-testid="map-tour-end" onClick={onEnd} aria-label="End tour" className="opacity-70 hover:opacity-100"><X className="w-4 h-4" /></button>
      </div>
      <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-3">{region.name}</h2>
      {notes.map((n) => (
        <Link key={n.slug} to={`/lineage/${n.slug}`} data-testid={`map-tour-read-${n.slug}`} className="block mt-4 group">
          <span className="font-serif font-bold underline underline-offset-4">{n.title}</span>
          <span className="block font-serif italic text-sm mt-1 leading-relaxed opacity-90">{n.summary}</span>
        </Link>
      ))}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button data-testid="map-tour-prev" disabled={step === 0} onClick={() => onStep(step - 1)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-current text-sm font-semibold disabled:opacity-30"><ArrowLeft className="w-4 h-4" /> Back</button>
        {step < TOUR.length - 1
          ? <button data-testid="map-tour-next" onClick={() => onStep(step + 1)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rw-bg text-rw-ink text-sm font-semibold">Next stop <ArrowRight className="w-4 h-4" /></button>
          : <button data-testid="map-tour-finish" onClick={onEnd} className="px-4 py-2 rounded-full bg-rw-bg text-rw-ink text-sm font-semibold">Finish the tour</button>}
      </div>
    </div>
  );
};

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get("region") || "lowcountry";
  // The tour lives in the URL so reload and browser Back keep the stop in step with the region.
  const touring = params.get("tour") === "1" && TOUR.includes(active);
  const step = touring ? TOUR.indexOf(active) : null;
  const { data: regions } = useFetch("/regions");
  const { data: notes } = useFetch("/lineage");
  const { data: plants } = useFetch(`/plants?region=${active}`);
  const region = regions?.find((r) => r.id === active);
  const regionNotes = (notes || []).filter((n) => n.region === active);
  const goStep = (i) => setParams({ region: TOUR[i], tour: "1" });
  const endTour = () => setParams({ region: active });
  return (
    <>
      <PageHead tag="Lineage map" title="Practices by region">Choose a region to see its lineage notes and the plants recorded there. The map is drawn by culture, not by state lines.</PageHead>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-[1.4fr_1fr] gap-10 items-start">
        <div className="relative bg-rw-mapbg border border-rw-line p-4 sm:p-8">
          {step === null && <button data-testid="map-tour-start" onClick={() => goStep(0)} className="absolute top-4 left-4 z-10 inline-flex items-center gap-2 bg-rw-clay text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-rw-claydark transition-colors"><Compass className="w-4 h-4" /> Take the guided tour</button>}
          <RegionMap active={active} onPick={(id) => setParams(touring ? { region: id, tour: "1" } : { region: id })} regions={regions} />
        </div>
        {region && (
          <div className="space-y-5">
            {step !== null && <TourCard step={step} region={region} notes={regionNotes} onStep={goStep} onEnd={endTour} />}
            <RegionPanel region={region} notes={regionNotes} plants={plants || []} />
          </div>
        )}
      </div>
    </>
  );
}
