import { useState } from "react";
import { REGION_NAMES } from "@/lib/api";

const inputCls = "w-full bg-rw-paper border border-rw-line px-3 py-2.5 text-sm focus:outline-none focus:border-rw-moss focus:ring-2 focus:ring-rw-moss/15 transition";
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);

const F = ({ label, required, children }) => (
  <label className="block"><span className="rw-tag text-rw-subtle">{label}{required && <span className="text-rw-clay"> *</span>}</span><div className="mt-1.5">{children}</div></label>
);

const Checks = ({ options, value, onChange, testid }) => (
  <div data-testid={testid} className="flex flex-wrap gap-2">
    {options.map(([id, label]) => {
      const on = value.includes(id);
      return (
        <button type="button" key={id} data-testid={`${testid}-${id}`} onClick={() => onChange(on ? value.filter((v) => v !== id) : [...value, id])} className={`px-3 py-1.5 text-xs border rounded-full transition-colors ${on ? "bg-rw-moss text-rw-bg border-rw-moss" : "border-rw-line hover:border-rw-moss"}`}>{label}</button>
      );
    })}
  </div>
);

const Actions = ({ missing, onCancel }) => (
  <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-rw-line">
    <button type="submit" data-testid="admin-save-plant-button" disabled={missing.length > 0} className="bg-rw-moss text-rw-bg px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-rw-mossdark disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Save entry</button>
    <button type="button" data-testid="editor-cancel-button" onClick={onCancel} className="text-sm text-rw-muted hover:text-rw-ink">Cancel</button>
    {missing.length > 0 && <p data-testid="editor-missing-fields" className="text-xs text-rw-clay">Still needed: {missing.join(", ")}</p>}
  </div>
);

export const PlantForm = ({ initial, notes, onSave, onCancel }) => {
  const s = initial.safety || {};
  const [f, setF] = useState({
    name: initial.name || "", slug: initial.slug || "", other: (initial.other_names || []).join(", "), botanical: initial.botanical_name || "",
    part: initial.part || "", regions: initial.regions || [], use: initial.traditional_use || "", lineage: initial.lineage || [],
    sources: (initial.sources || []).join("\n"), tox: s.toxicity || "", inter: s.interactions || "", preg: s.pregnancy || "", status: initial.status || "draft",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const slug = f.slug || slugify(f.name);
  const missing = [
    !f.name.trim() && "name", !f.regions.length && "region", !f.use.trim() && "traditional use",
    !lines(f.sources).length && "a source", !f.tox.trim() && "toxicity", !f.inter.trim() && "medicine interactions", !f.preg.trim() && "pregnancy caution",
  ].filter(Boolean);
  const submit = (e) => {
    e.preventDefault();
    if (missing.length) return;
    onSave({
      slug, name: f.name, other_names: f.other.split(",").map((x) => x.trim()).filter(Boolean), botanical_name: f.botanical, part: f.part,
      regions: f.regions, traditional_use: f.use, lineage: f.lineage, sources: lines(f.sources),
      safety: { toxicity: f.tox, interactions: f.inter, pregnancy: f.preg }, status: f.status,
    });
  };
  return (
    <form data-testid="editor-plant-form" onSubmit={submit} className="space-y-5 bg-rw-paper/60 border border-rw-line p-6 sm:p-8">
      <div className="grid sm:grid-cols-2 gap-5">
        <F label="Name" required><input data-testid="editor-plant-name" value={f.name} onChange={set("name")} className={inputCls} /></F>
        <F label="Web address (slug)"><input data-testid="editor-plant-slug" value={slug} onChange={set("slug")} className={inputCls} /></F>
        <F label="Other names, comma separated"><input data-testid="editor-plant-other" value={f.other} onChange={set("other")} className={inputCls} /></F>
        <F label="Botanical name"><input data-testid="editor-plant-botanical" value={f.botanical} onChange={set("botanical")} className={inputCls} /></F>
        <F label="Part used"><input data-testid="editor-plant-part" value={f.part} onChange={set("part")} placeholder="Root, Bark, Leaf…" className={inputCls} /></F>
        <F label="Status">
          <select data-testid="editor-plant-status" value={f.status} onChange={set("status")} className={inputCls}><option value="draft">Draft</option><option value="reviewed">Reviewed</option></select>
        </F>
      </div>
      <F label="Region" required><Checks testid="editor-plant-regions" options={Object.entries(REGION_NAMES)} value={f.regions} onChange={(regions) => setF({ ...f, regions })} /></F>
      <F label="How it was traditionally used (as history)" required><textarea data-testid="editor-plant-use" rows={5} value={f.use} onChange={set("use")} placeholder="Who used it, where and when. Past tense. No health claims." className={inputCls} /></F>
      <F label="Lineage notes it belongs to"><Checks testid="editor-plant-lineage" options={notes.map((n) => [n.slug, n.title])} value={f.lineage} onChange={(lineage) => setF({ ...f, lineage })} /></F>
      <F label="Sources, one per line" required><textarea data-testid="editor-plant-sources" rows={3} value={f.sources} onChange={set("sources")} className={inputCls} /></F>
      <div className="bg-rw-warnbg/60 border border-amber-600/30 p-5 space-y-4">
        <p className="rw-tag text-rw-warntext">Safety note (required)</p>
        <F label="Toxicity" required><textarea data-testid="editor-plant-toxicity" rows={2} value={f.tox} onChange={set("tox")} className={inputCls} /></F>
        <F label="Interactions with common medicines" required><textarea data-testid="editor-plant-interactions" rows={2} value={f.inter} onChange={set("inter")} className={inputCls} /></F>
        <F label="Pregnancy cautions" required><textarea data-testid="editor-plant-pregnancy" rows={2} value={f.preg} onChange={set("preg")} className={inputCls} /></F>
      </div>
      <Actions missing={missing} onCancel={onCancel} />
    </form>
  );
};

const ElderRow = ({ e, i, onChange, onRemove }) => {
  const set = (k) => (ev) => onChange({ ...e, [k]: k === "consent_confirmed" ? ev.target.checked : ev.target.value });
  return (
    <div data-testid={`editor-elder-${i}`} className="border border-rw-line bg-rw-paper p-4 space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <F label="Elder's name" required><input data-testid={`editor-elder-${i}-name`} value={e.name} onChange={set("name")} className={inputCls} /></F>
        <F label="Community or place"><input data-testid={`editor-elder-${i}-community`} value={e.community} onChange={set("community")} className={inputCls} /></F>
        <F label="Date of written agreement" required><input type="date" data-testid={`editor-elder-${i}-date`} value={e.consent_date} onChange={set("consent_date")} className={inputCls} /></F>
        <F label="Where the signed agreement is kept (private)" required><input data-testid={`editor-elder-${i}-kept`} value={e.consent_kept_at} onChange={set("consent_kept_at")} placeholder="e.g. Signed form, Rootworks files, folder 3" className={inputCls} /></F>
      </div>
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" data-testid={`editor-elder-${i}-confirm`} checked={e.consent_confirmed} onChange={set("consent_confirmed")} className="accent-[rgb(var(--rw-moss))]" /> I have this elder's written agreement to be named</label>
        <button type="button" data-testid={`editor-elder-${i}-remove`} onClick={onRemove} className="text-xs text-rw-clay hover:underline">Remove</button>
      </div>
    </div>
  );
};

const NEW_ELDER = { name: "", community: "", consent_date: "", consent_kept_at: "", consent_confirmed: false };
const elderOk = (e) => e.name.trim() && e.consent_date && e.consent_kept_at.trim() && e.consent_confirmed;

export const LineageForm = ({ initial, onSave, onCancel }) => {
  const [elders, setElders] = useState(initial.elders || []);
  const [f, setF] = useState({
    title: initial.title || "", slug: initial.slug || "", region: initial.region || "", summary: initial.summary || "", body: initial.body || "",
    credits: (initial.credits || []).join("\n"), sources: (initial.sources || []).join("\n"), status: initial.status || "draft",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const slug = f.slug || slugify(f.title);
  const missing = [!f.title.trim() && "title", !f.region && "region", !f.summary.trim() && "summary", !f.body.trim() && "text", !lines(f.sources).length && "a source", elders.some((e) => !elderOk(e)) && "each elder's written agreement details"].filter(Boolean);
  const submit = (e) => {
    e.preventDefault();
    if (missing.length) return;
    onSave({ slug, title: f.title, region: f.region, summary: f.summary, body: f.body, credits: lines(f.credits), elders, sources: lines(f.sources), status: f.status });
  };
  return (
    <form data-testid="editor-lineage-form" onSubmit={submit} className="space-y-5 bg-rw-paper/60 border border-rw-line p-6 sm:p-8">
      <div className="grid sm:grid-cols-2 gap-5">
        <F label="Title" required><input data-testid="editor-lineage-title" value={f.title} onChange={set("title")} className={inputCls} /></F>
        <F label="Web address (slug)"><input data-testid="editor-lineage-slug" value={slug} onChange={set("slug")} className={inputCls} /></F>
        <F label="Region" required>
          <select data-testid="editor-lineage-region" value={f.region} onChange={set("region")} className={inputCls}>
            <option value="">Choose…</option>{Object.entries(REGION_NAMES).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
          </select>
        </F>
        <F label="Status">
          <select data-testid="editor-lineage-status" value={f.status} onChange={set("status")} className={inputCls}><option value="draft">Draft</option><option value="reviewed">Reviewed</option></select>
        </F>
      </div>
      <F label="Summary" required><input data-testid="editor-lineage-summary" value={f.summary} onChange={set("summary")} className={inputCls} /></F>
      <F label="Text (blank line between paragraphs)" required><textarea data-testid="editor-lineage-body" rows={10} value={f.body} onChange={set("body")} className={`${inputCls} font-serif`} /></F>
      <F label="Credited regions, communities and published sources, one per line"><textarea data-testid="editor-lineage-credits" rows={3} value={f.credits} onChange={set("credits")} placeholder="Communities, archives and published elders. Living elders go below." className={inputCls} /></F>
      <div>
        <span className="rw-tag text-rw-subtle">Living elders credited (written agreement required)</span>
        <div className="mt-2 space-y-3">
          {elders.map((e, i) => <ElderRow key={i} e={e} i={i} onChange={(ne) => setElders(elders.map((x, j) => (j === i ? ne : x)))} onRemove={() => setElders(elders.filter((_, j) => j !== i))} />)}
          <button type="button" data-testid="editor-add-elder-button" onClick={() => setElders([...elders, { ...NEW_ELDER }])} className="text-sm font-semibold text-rw-moss hover:text-rw-clay">+ Add an elder</button>
        </div>
      </div>
      <F label="Sources, one per line" required><textarea data-testid="editor-lineage-sources" rows={3} value={f.sources} onChange={set("sources")} className={inputCls} /></F>
      <Actions missing={missing} onCancel={onCancel} />
    </form>
  );
};
