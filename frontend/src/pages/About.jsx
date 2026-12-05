import { PageHead } from "@/components/EntryBits";
import { DISCLAIMER } from "@/components/Layout";

const RULES = [
  ["Cultural, not religious", "Rootworks documents rootwork as the cultural heritage of Black American communities. It does not teach religious practice."],
  ["Never a health claim", "Traditional uses are written as history: who used a plant, where and when. Nothing here is advice, and the library cannot be searched by symptom."],
  ["A source and a safety note, always", "An entry cannot be saved without at least one published source or oral history, and a safety note covering toxicity, interactions with common medicines and pregnancy."],
  ["Credit the people", "Lineage notes name the regions, communities and elders who kept the knowledge. Living elders are only named with their written agreement."],
  ["Your family's stories stay yours", "The Family Journal is stored only in your browser on this device. Rootworks never receives it. Export a copy to keep it safe."],
  ["What we will not build", "No social feed, no selling herbs, and nothing that suggests a plant for a symptom."],
];

export default function About() {
  return (
    <>
      <PageHead tag="Principles" title="The rules Rootworks keeps">{DISCLAIMER}</PageHead>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid md:grid-cols-2 gap-x-12 gap-y-10">
        {RULES.map(([t, b], i) => (
          <div key={t} data-testid={`about-rule-${i}`} className="border-t border-rw-line pt-6">
            <span className="font-mono text-xs text-rw-clay">0{i + 1}</span>
            <h3 className="font-serif text-xl font-bold mt-2">{t}</h3>
            <p className="text-sm text-rw-muted leading-relaxed mt-2">{b}</p>
          </div>
        ))}
      </div>
    </>
  );
}
