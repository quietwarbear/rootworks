import { Link } from "react-router-dom";
import { ArrowRight, BookMarked, Map, Mic, Library as LibIcon } from "lucide-react";
import { useFetch } from "@/lib/api";

const HERO = "https://images.unsplash.com/photo-1780348545581-a67ed0ce3dec?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600";
const PLATE = "https://images.unsplash.com/photo-1726924244999-95eb16972c9d?crop=entropy&cs=srgb&fm=jpg&q=85&w=1000";

const PILLARS = [
  [LibIcon, "Library", "Plants and roots with their names, regions, history, sources and a safety note on every one.", "/library", "home-pillar-library"],
  [Map, "Lineage", "Where practices come from, crediting the regions, communities and elders who kept them.", "/lineage", "home-pillar-lineage"],
  [Mic, "Family Journal", "Record what was done, who taught it and the story, in writing and in an elder's own voice.", "/journal", "home-pillar-journal"],
  [BookMarked, "Family Book", "Turn your journal into a printed keepsake book to pass down.", "/book", "home-pillar-book"],
];

export default function Home() {
  const { data: plants } = useFetch("/plants");
  const { data: notes } = useFetch("/lineage");
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-20 grid lg:grid-cols-[1.15fr_1fr] gap-12 items-center">
          <div className="rw-rise">
            <span className="rw-tag text-rw-clay">A living archive · Black American rootwork</span>
            <h1 className="font-serif font-black text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight mt-5">
              Learn it. Keep it.<br /><span className="italic font-normal text-rw-moss">Pass it on.</span>
            </h1>
            <p className="mt-7 text-base sm:text-lg text-rw-muted leading-relaxed max-w-xl">
              Rootworks is a place to learn, keep and pass on Black American rootwork as a healing cultural practice,
              with a better source than social media and every entry tied to the people and places it came from.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/library" data-testid="home-explore-library-btn" className="inline-flex items-center gap-2 bg-rw-moss text-rw-bg px-6 py-3 rounded-full text-sm font-semibold hover:bg-rw-mossdark transition-colors duration-200 group">
                Explore the library <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link to="/journal" data-testid="home-start-journal-btn" className="inline-flex items-center gap-2 border border-rw-ink/80 px-6 py-3 rounded-full text-sm font-semibold hover:bg-rw-ink hover:text-rw-bg transition-colors duration-200">
                Start your family journal
              </Link>
            </div>
            <div className="mt-12 flex gap-10 text-sm">
              <div><p data-testid="home-plant-count" className="font-serif text-3xl font-bold">{plants?.length ?? "—"}</p><p className="text-rw-subtle">plants and roots</p></div>
              <div><p data-testid="home-lineage-count" className="font-serif text-3xl font-bold">{notes?.length ?? "—"}</p><p className="text-rw-subtle">lineage notes</p></div>
              <div><p className="font-serif text-3xl font-bold">0</p><p className="text-rw-subtle">health claims</p></div>
            </div>
          </div>
          <div className="relative h-[420px] sm:h-[520px] rw-rise" style={{ animationDelay: "0.15s" }}>
            <img src={HERO} alt="Live oak draped in Spanish moss" className="absolute right-0 top-0 w-[82%] h-[78%] object-cover rounded-sm shadow-[0_8px_28px_rgba(45,74,62,0.18)]" />
            <img src={PLATE} alt="Botanical root plate" className="absolute left-0 bottom-0 w-[52%] h-[48%] object-cover rounded-sm border-[6px] border-rw-paper shadow-[0_8px_28px_rgba(45,74,62,0.18)]" />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-rw-line">
          {PILLARS.map(([Icon, title, body, to, id], i) => (
            <Link key={to} to={to} data-testid={id} className="group border-r border-b border-rw-line p-7 bg-rw-paper/60 hover:bg-rw-paper transition-colors duration-200 rw-rise" style={{ animationDelay: `${0.1 * i}s` }}>
              <Icon className="w-5 h-5 text-rw-clay" />
              <h3 className="font-serif text-xl font-bold mt-5">{title}</h3>
              <p className="text-sm text-rw-muted leading-relaxed mt-2">{body}</p>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-rw-moss mt-5 group-hover:gap-2 transition-all">Open <ArrowRight className="w-3.5 h-3.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 grid md:grid-cols-[1fr_1.4fr] gap-12">
        <div>
          <span className="rw-tag text-rw-clay">Built in</span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-3 leading-snug">Two rules, on every page</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-8">
          <div className="border-l-2 border-rw-moss pl-5">
            <h3 className="font-serif text-lg font-bold">Cultural, not religious</h3>
            <p className="text-sm text-rw-muted leading-relaxed mt-2">Rootwork is presented as the cultural heritage of Black American communities, told through history, scholarship and oral history.</p>
          </div>
          <div className="border-l-2 border-rw-clay pl-5">
            <h3 className="font-serif text-lg font-bold">Never a health claim</h3>
            <p className="text-sm text-rw-muted leading-relaxed mt-2">Uses are told as history. No entry can be published without a source and a safety note, and nothing here suggests a plant for a symptom.</p>
          </div>
        </div>
      </section>
    </>
  );
}
