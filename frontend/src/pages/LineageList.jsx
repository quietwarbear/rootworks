import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useFetch } from "@/lib/api";
import { useRegionNames } from "@/lib/regions";
import { PageHead } from "@/components/EntryBits";

export default function LineageList() {
  const { data } = useFetch("/lineage");
  const REGION_NAMES = useRegionNames();
  return (
    <>
      <PageHead tag="Lineage notes" title="Where the practices come from">
        Each note credits the regions, communities and elders who kept this knowledge, drawn from published scholarship and recorded oral history.
      </PageHead>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 border-t border-rw-line">
        {(data || []).map((n, i) => (
          <Link key={n.slug} to={`/lineage/${n.slug}`} data-testid={`lineage-card-${n.slug}`} className="group grid md:grid-cols-[80px_1fr_220px_40px] gap-4 md:gap-8 items-baseline py-9 border-b border-rw-line hover:bg-rw-paper/70 transition-colors px-2 rw-rise" style={{ animationDelay: `${i * 0.06}s` }}>
            <span className="font-mono text-sm text-rw-clay">0{i + 1}</span>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold group-hover:text-rw-moss transition-colors">{n.title}</h2>
              <p className="text-sm sm:text-base text-rw-muted mt-2 max-w-2xl leading-relaxed">{n.summary}</p>
            </div>
            <span className="rw-tag text-rw-subtle">{REGION_NAMES[n.region]}</span>
            <ArrowRight className="w-5 h-5 text-rw-subtle group-hover:text-rw-moss group-hover:translate-x-1 transition-transform hidden md:block" />
          </Link>
        ))}
      </div>
    </>
  );
}
