import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useFetch } from "@/lib/api";
import { SafetyNote, SourceList, RegionStamp, DraftBadge } from "@/components/EntryBits";

export default function PlantDetail() {
  const { slug } = useParams();
  const { data: p, loading, error } = useFetch(`/plants/${slug}`);
  const { data: notes } = useFetch("/lineage");
  if (loading) return <p className="max-w-4xl mx-auto px-5 py-20 text-rw-muted">Loading…</p>;
  if (error) return <p data-testid="plant-not-found" className="max-w-4xl mx-auto px-5 py-20">This entry was not found. <Link to="/library" className="underline">Back to the library</Link></p>;
  const linked = (notes || []).filter((n) => p.lineage.includes(n.slug));
  return (
    <article className="max-w-5xl mx-auto px-5 sm:px-8 pt-10 rw-rise">
      <Link to="/library" data-testid="plant-back-link" className="inline-flex items-center gap-1.5 text-sm text-rw-muted hover:text-rw-moss"><ArrowLeft className="w-4 h-4" /> Library</Link>
      <header className="mt-8 pb-10 border-b border-rw-line">
        <div className="flex flex-wrap items-center gap-3"><span className="rw-tag text-rw-subtle">{p.part}</span><DraftBadge status={p.status} /></div>
        <h1 data-testid="plant-name" className="font-serif font-black text-4xl sm:text-5xl lg:text-6xl tracking-tight mt-4">{p.name}</h1>
        <p className="font-serif italic text-lg text-rw-muted mt-3">{p.botanical_name}</p>
        <p data-testid="plant-other-names" className="mt-5 text-sm"><span className="rw-tag text-rw-subtle mr-2">Other names</span>{p.other_names.join(" · ")}</p>
        <div className="mt-5 flex flex-wrap gap-2">{p.regions.map((r) => <RegionStamp key={r} id={r} />)}</div>
      </header>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-12 py-12">
        <section>
          <span className="rw-tag text-rw-clay">How it was traditionally used · as history</span>
          <p data-testid="plant-traditional-use" className="font-serif text-lg leading-[1.85] mt-4 first-letter:text-5xl first-letter:font-black first-letter:float-left first-letter:mr-2 first-letter:leading-none first-letter:text-rw-moss">{p.traditional_use}</p>
          <p className="text-xs text-rw-subtle mt-6 italic">This describes historical and cultural practice. It is not a recommendation to use this plant.</p>
        </section>
        <aside data-testid="plant-lineage-links">
          <span className="rw-tag text-rw-moss">Lineage</span>
          <div className="mt-4 space-y-3">
            {linked.map((n) => (
              <Link key={n.slug} to={`/lineage/${n.slug}`} data-testid={`plant-lineage-link-${n.slug}`} className="group block border border-rw-line bg-rw-paper p-4 hover:border-rw-moss transition-colors">
                <p className="font-serif font-bold flex items-start justify-between gap-2">{n.title}<ArrowUpRight className="w-4 h-4 shrink-0 text-rw-subtle group-hover:text-rw-moss" /></p>
                <p className="text-xs text-rw-muted mt-1.5 line-clamp-2">{n.summary}</p>
              </Link>
            ))}
            {linked.length === 0 && <p className="text-sm text-rw-subtle">No lineage note linked yet.</p>}
          </div>
        </aside>
      </div>

      <SafetyNote safety={p.safety} />
      <div className="mt-12"><SourceList sources={p.sources} /></div>
    </article>
  );
}
