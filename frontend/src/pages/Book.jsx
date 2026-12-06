import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Printer, Mic } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { listEntries, getFamily, setFamily } from "@/lib/journalDb";
import { useFetch } from "@/lib/api";
import { DISCLAIMER } from "@/components/Layout";
import { fmt } from "@/components/VoiceRecorder";

const COVER = "https://images.unsplash.com/photo-1673208126879-18094b40d9cf?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";
const pageCls = "book-page bg-[#FFFDF8] border border-rw-line shadow-[0_8px_28px_rgba(45,74,62,0.10)] mx-auto max-w-[8.5in] min-h-[10in] p-10 sm:p-16 mb-10";

const Cover = ({ family }) => (
  <section data-testid="book-cover" className={`${pageCls} flex flex-col`}>
    <span className="rw-tag text-rw-clay">A Rootworks family book</span>
    <h1 className="font-serif font-black text-5xl sm:text-6xl leading-tight mt-8">{family.name ? `The ${family.name} Family` : "Our Family"}</h1>
    <p className="font-serif italic text-2xl text-rw-moss mt-3">What we were taught, and who taught us</p>
    <img src={COVER} alt="" className="w-full h-72 object-cover mt-12 grayscale-[30%]" />
    {family.dedication && <p className="font-serif italic text-lg mt-12 text-center max-w-md mx-auto leading-relaxed">{family.dedication}</p>}
    <p className="mt-auto pt-12 text-xs text-rw-subtle">{new Date().getFullYear()}</p>
  </section>
);

const Contents = ({ entries }) => (
  <section className={pageCls}>
    <h2 className="font-serif text-3xl font-bold">Contents</h2>
    <ol className="mt-8 space-y-3">
      {entries.map((e, i) => (
        <li key={e.id} className="flex items-baseline gap-3 font-serif">
          <span className="font-mono text-xs text-rw-clay w-6">{i + 1}</span>
          <span className="flex-1 border-b border-dotted border-rw-line pb-1">{e.title}</span>
          <span className="text-sm text-rw-subtle">{e.taught_by}</span>
        </li>
      ))}
    </ol>
  </section>
);

const EntryPage = ({ e, i, plant }) => (
  <section data-testid={`book-entry-${e.id}`} className={pageCls}>
    <span className="font-mono text-xs text-rw-clay">Chapter {i + 1}</span>
    <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-3 leading-tight">{e.title}</h2>
    <p className="text-sm text-rw-moss mt-3">{[e.taught_by && `Taught by ${e.taught_by}${e.relation ? `, ${e.relation}` : ""}`, e.place, e.when].filter(Boolean).join(" · ")}</p>
    <div className="w-16 border-t-2 border-rw-clay my-8" />
    <p className="font-serif text-[17px] leading-[1.9] whitespace-pre-line">{e.story || ""}</p>
    {e.recordings?.length > 0 && (
      <div data-testid={`book-voice-codes-${e.id}`} className="mt-10 border-t border-rw-line pt-5 grid sm:grid-cols-2 gap-5">
        {e.recordings.map((r) => (
          <div key={r.id} className="flex items-center gap-4">
            <QRCodeSVG value={r.cloud ? `${window.location.origin}/listen/c/${r.cloud.token}` : `${window.location.origin}/listen/${e.id}/${r.id}`} size={84} bgColor="#FFFDF8" fgColor="#1C1917" level="M" />
            <div className="text-xs text-rw-muted leading-relaxed">
              <p className="flex items-center gap-1.5 font-semibold text-rw-ink"><Mic className="w-3.5 h-3.5" /> Hear this voice</p>
              <p>{r.label} ({fmt(r.duration || 0)})</p>
              <p className="italic">{r.cloud ? "Scan with any phone to listen." : "Scan with the device that keeps the family journal."}</p>
            </div>
          </div>
        ))}
      </div>
    )}
    {plant && (
      <div className="mt-8 bg-rw-warnbg/70 border border-amber-600/30 p-4 text-xs leading-relaxed text-rw-warntext">
        <p className="font-semibold">{plant.name} ({plant.botanical_name}): safety note</p>
        <p className="mt-1">{plant.safety.toxicity} {plant.safety.interactions} {plant.safety.pregnancy}</p>
      </div>
    )}
  </section>
);

export default function Book() {
  const [entries, setEntries] = useState(null);
  const [family, setFam] = useState(getFamily());
  const { data: plants } = useFetch("/plants");
  useEffect(() => { listEntries().then((e) => setEntries([...e].reverse())); }, []);
  const update = (k, v) => { const f = { ...family, [k]: v }; setFam(f); setFamily(f); };

  if (entries && !entries.length)
    return (
      <div data-testid="book-empty-state" className="max-w-2xl mx-auto px-5 py-24 text-center">
        <h1 className="font-serif text-4xl font-black">Your family book starts with a journal entry</h1>
        <p className="text-rw-muted mt-4">Add stories to your family journal, then come back to print them as a keepsake book.</p>
        <Link to="/journal" data-testid="book-go-journal-link" className="inline-block mt-8 bg-rw-moss text-rw-bg px-6 py-3 rounded-full text-sm font-semibold">Open the journal</Link>
      </div>
    );

  return (
    <div className="pt-10">
      <div className="no-print max-w-[8.5in] mx-auto px-5 mb-10">
        <span className="rw-tag text-rw-clay">Family book</span>
        <h1 className="font-serif font-black text-4xl sm:text-5xl mt-3">Print your family book</h1>
        <p className="text-rw-muted mt-3 text-sm">Made from the journal on this device. Print it, or choose "Save as PDF" in the print window to send it to a print shop.</p>
        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          <input data-testid="book-family-name-input" value={family.name} onChange={(e) => update("name", e.target.value)} placeholder="Family name" className="bg-rw-paper border border-rw-line px-3 py-2.5 text-sm focus:outline-none focus:border-rw-moss" />
          <input data-testid="book-dedication-input" value={family.dedication || ""} onChange={(e) => update("dedication", e.target.value)} placeholder="Dedication, e.g. For Mama Lou, who knew every plant by name" className="bg-rw-paper border border-rw-line px-3 py-2.5 text-sm focus:outline-none focus:border-rw-moss" />
        </div>
        <button data-testid="print-family-book-button" onClick={() => window.print()} className="mt-5 inline-flex items-center gap-2 bg-rw-moss text-rw-bg px-6 py-3 rounded-full text-sm font-semibold hover:bg-rw-mossdark transition-colors"><Printer className="w-4 h-4" /> Print the book</button>
      </div>
      {entries && (
        <div data-testid="family-book">
          <Cover family={family} />
          <Contents entries={entries} />
          {entries.map((e, i) => <EntryPage key={e.id} e={e} i={i} plant={plants?.find((p) => p.slug === e.plant)} />)}
          <section className={pageCls}>
            <p className="rw-tag text-rw-subtle">A note on this book</p>
            <p data-testid="book-disclaimer" className="font-serif mt-4 leading-relaxed">{DISCLAIMER}</p>
            <p className="text-sm text-rw-muted mt-4">These are a family's own memories, kept as cultural heritage.</p>
          </section>
        </div>
      )}
    </div>
  );
}
