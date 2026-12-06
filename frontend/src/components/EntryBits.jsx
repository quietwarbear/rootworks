import { Link } from "react-router-dom";
import { AlertTriangle, BookOpen } from "lucide-react";
import { useRegionNames } from "@/lib/regions";

export const SafetyNote = ({ safety, compact = false }) => (
  <section data-testid="plant-safety-warning" className="border border-amber-600/40 bg-rw-warnbg text-rw-warntext rounded-sm p-5 sm:p-6">
    <div className="flex items-center gap-2 mb-3">
      <AlertTriangle className="w-4 h-4" />
      <span className="rw-tag">Safety note</span>
    </div>
    <dl className={`grid gap-3 text-sm leading-relaxed ${compact ? "" : "sm:grid-cols-3 sm:gap-6"}`}>
      {[["Toxicity", safety.toxicity], ["Medicines", safety.interactions], ["Pregnancy", safety.pregnancy]].map(([k, v]) => (
        <div key={k}><dt className="font-semibold mb-1">{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  </section>
);

export const SourceList = ({ sources, testid = "plant-source-citation" }) => (
  <section data-testid={testid}>
    <div className="flex items-center gap-2 mb-3 text-rw-moss"><BookOpen className="w-4 h-4" /><span className="rw-tag">Sources</span></div>
    <ol className="space-y-2 text-sm text-rw-muted leading-relaxed list-decimal pl-5">
      {sources.map((s) => <li key={s}>{s}</li>)}
    </ol>
  </section>
);

export const RegionStamp = ({ id }) => {
  const REGION_NAMES = useRegionNames();
  return (
  <Link to={`/map?region=${id}`} data-testid={`region-stamp-${id}`} className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-mono tracking-wider uppercase border border-rw-moss/25 bg-rw-mosslight text-rw-moss hover:bg-rw-moss hover:text-rw-bg transition-colors duration-200">
    {REGION_NAMES[id] || id}
  </Link>
  );
};

export const DraftBadge = ({ status }) =>
  status === "draft" ? (
    <span data-testid="entry-draft-badge" title="Drafted from published sources; awaiting curator review" className="rw-tag text-rw-clay border border-rw-clay/30 bg-rw-claytint px-2 py-0.5">Draft · awaiting review</span>
  ) : (
    <span className="rw-tag text-rw-moss border border-rw-moss/30 bg-rw-mosslight px-2 py-0.5">Reviewed</span>
  );

export const PageHead = ({ tag, title, children }) => (
  <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-10 rw-rise">
    <span className="rw-tag text-rw-clay">{tag}</span>
    <h1 className="font-serif font-black text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.05] mt-4 max-w-4xl">{title}</h1>
    {children && <div className="mt-6 max-w-2xl text-base sm:text-lg text-rw-muted leading-relaxed">{children}</div>}
  </div>
);
