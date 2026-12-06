import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Users } from "lucide-react";
import { useFetch } from "@/lib/api";
import { SourceList, RegionStamp, DraftBadge } from "@/components/EntryBits";

const BANNER = "https://images.unsplash.com/photo-1748715712939-6b278c478663?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600";

export default function LineageDetail() {
  const { slug } = useParams();
  const { data: n, loading, error } = useFetch(`/lineage/${slug}`);
  const { data: plants } = useFetch(`/plants?lineage=${slug}`);
  if (loading) return <p className="max-w-4xl mx-auto px-5 py-20 text-rw-muted">Loading…</p>;
  if (error) return <p data-testid="lineage-not-found" className="max-w-4xl mx-auto px-5 py-20">This note was not found. <Link to="/lineage" className="underline">Back</Link></p>;
  return (
    <article className="rw-rise">
      <div className="relative h-56 sm:h-72 overflow-hidden">
        <img src={BANNER} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-rw-bg via-rw-bg/40 to-transparent" />
      </div>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 -mt-20 relative">
        <Link to="/lineage" data-testid="lineage-back-link" className="inline-flex items-center gap-1.5 text-sm text-rw-muted hover:text-rw-moss"><ArrowLeft className="w-4 h-4" /> Lineage notes</Link>
        <div className="mt-5 flex flex-wrap items-center gap-3"><RegionStamp id={n.region} /><DraftBadge status={n.status} /></div>
        <h1 data-testid="lineage-title" className="font-serif font-black text-4xl sm:text-5xl tracking-tight mt-4 leading-tight">{n.title}</h1>
        <p className="font-serif italic text-lg text-rw-muted mt-4">{n.summary}</p>
        <div data-testid="lineage-body" className="mt-10 space-y-6 font-serif text-[17px] leading-[1.9]">
          {n.body.split("\n\n").map((para, i) => <p key={i}>{para}</p>)}
        </div>

        <section data-testid="lineage-credits" className="mt-12 bg-rw-mosslight border border-rw-moss/20 p-6">
          <div className="flex items-center gap-2 text-rw-moss"><Users className="w-4 h-4" /><span className="rw-tag">Credited to</span></div>
          <ul className="mt-3 space-y-1.5 text-sm">{n.credits.map((c) => <li key={c}>— {c}</li>)}</ul>
          {n.elders?.length > 0 && (
            <div data-testid="lineage-elders" className="mt-5 pt-4 border-t border-rw-moss/20">
              <span className="rw-tag text-rw-moss">Elders</span>
              <ul className="mt-2 space-y-2 text-sm">
                {n.elders.map((e) => (
                  <li key={e.name}><span className="font-serif font-bold">{e.name}</span>{e.community && `, ${e.community}`}<span className="block text-xs text-rw-subtle">Named with their written agreement, {e.consent_date}</span></li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="mt-12">
          <span className="rw-tag text-rw-clay">Plants in this lineage</span>
          <div className="mt-4 flex flex-wrap gap-2">
            {(plants || []).map((p) => (
              <Link key={p.slug} to={`/library/${p.slug}`} data-testid={`lineage-plant-link-${p.slug}`} className="px-4 py-2 border border-rw-line bg-rw-paper text-sm font-medium hover:border-rw-moss hover:text-rw-moss transition-colors">{p.name}</Link>
            ))}
          </div>
        </section>
        <div className="mt-12"><SourceList sources={n.sources} testid="lineage-sources" /></div>
      </div>
    </article>
  );
}
