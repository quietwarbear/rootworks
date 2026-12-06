import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Download, Upload, Lock, Pencil, Trash2, Plus, BookMarked } from "lucide-react";
import { listEntries, saveEntry, deleteEntry, exportJournal, importJournal, getFamily, setFamily } from "@/lib/journalDb";
import { useFetch } from "@/lib/api";
import { PageHead } from "@/components/EntryBits";
import { VoiceRecorder, AudioClip } from "@/components/VoiceRecorder";
import { VoiceBackup, removeOnlineCopy } from "@/components/VoiceBackup";

const BLANK = { title: "", plant: "", taught_by: "", relation: "", place: "", when: "", story: "", recordings: [] };

const Field = ({ label, children }) => (
  <label className="block"><span className="rw-tag text-rw-subtle">{label}</span><div className="mt-1.5">{children}</div></label>
);
const inputCls = "w-full bg-rw-paper border border-rw-line px-3 py-2.5 text-sm focus:outline-none focus:border-rw-moss focus:ring-2 focus:ring-rw-moss/15 transition";

const EntryForm = ({ initial, plants, onSave, onCancel }) => {
  const [e, setE] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k) => (ev) => setE({ ...e, [k]: ev.target.value });
  const submit = (ev) => {
    ev.preventDefault();
    if (busy) return toast.error("Stop the recording before saving");
    if (!e.title.trim()) return toast.error("Write what was done first");
    onSave(e);
  };
  return (
    <form data-testid="journal-entry-form" onSubmit={submit} className="bg-rw-paper border border-rw-line p-6 sm:p-8 space-y-5 shadow-[0_8px_28px_rgba(45,74,62,0.08)]">
      <Field label="What was done"><input data-testid="journal-title-input" value={e.title} onChange={set("title")} placeholder="e.g. Gathering life everlasting in the old field" className={inputCls} /></Field>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Who taught it"><input data-testid="journal-taught-by-input" value={e.taught_by} onChange={set("taught_by")} placeholder="Name" className={inputCls} /></Field>
        <Field label="How they're related"><input data-testid="journal-relation-input" value={e.relation} onChange={set("relation")} placeholder="Grandmother, uncle, neighbour…" className={inputCls} /></Field>
        <Field label="Where"><input data-testid="journal-place-input" value={e.place} onChange={set("place")} placeholder="St. Helena Island, SC" className={inputCls} /></Field>
        <Field label="When"><input data-testid="journal-when-input" value={e.when} onChange={set("when")} placeholder="Summers in the 1960s" className={inputCls} /></Field>
      </div>
      <Field label="Plant from the library (optional)">
        <select data-testid="journal-plant-select" value={e.plant} onChange={set("plant")} className={inputCls}>
          <option value="">None</option>
          {(plants || []).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="The story behind it"><textarea data-testid="journal-story-input" value={e.story} onChange={set("story")} rows={6} placeholder="Tell it the way it was told to you." className={`${inputCls} font-serif leading-relaxed`} /></Field>
      <div>
        <span className="rw-tag text-rw-subtle">Voices</span>
        <div className="mt-2 space-y-2">
          {e.recordings.map((r, i) => <AudioClip key={r.id} rec={r} testid={`journal-form-recording-${i}`} onDelete={async () => {
            if (r.cloud && !window.confirm("This voice is backed up online. Removing it here also removes the online copy. Continue?")) return;
            try { await removeOnlineCopy(r); } catch { return toast.error("Could not remove the online copy. Try again."); }
            setE({ ...e, recordings: e.recordings.filter((x) => x.id !== r.id) });
          }} />)}
          <VoiceRecorder onBusy={setBusy} onRecorded={(r) => setE((cur) => ({ ...cur, recordings: [...cur.recordings, r] }))} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" data-testid="journal-save-entry-button" disabled={busy} className="disabled:opacity-40 bg-rw-moss text-rw-bg px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-rw-mossdark transition-colors">Save to this device</button>
        <button type="button" data-testid="journal-cancel-button" onClick={onCancel} className="px-5 py-2.5 text-sm text-rw-muted hover:text-rw-ink">Cancel</button>
      </div>
    </form>
  );
};

const EntryCard = ({ e, plantName, onEdit, onDelete, onRecChange }) => (
  <article data-testid={`journal-entry-${e.id}`} className="bg-rw-paper border border-rw-line p-6 sm:p-7 rw-rise">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="rw-tag text-rw-subtle">{[e.when, e.place].filter(Boolean).join(" · ") || "Undated"}</p>
        <h3 className="font-serif text-xl font-bold mt-2">{e.title}</h3>
        {e.taught_by && <p className="text-sm text-rw-moss mt-1">Taught by {e.taught_by}{e.relation && `, ${e.relation}`}</p>}
      </div>
      <div className="flex gap-1 shrink-0">
        <button data-testid={`journal-edit-${e.id}`} onClick={onEdit} className="p-2 text-rw-subtle hover:text-rw-moss" aria-label="Edit"><Pencil className="w-4 h-4" /></button>
        <button data-testid={`journal-delete-${e.id}`} onClick={onDelete} className="p-2 text-rw-subtle hover:text-rw-clay" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
    {e.story && <p className="font-serif text-[15px] leading-relaxed mt-4 whitespace-pre-line text-rw-ink/90">{e.story}</p>}
    {plantName && <Link to={`/library/${e.plant}`} className="inline-block mt-4 text-xs font-mono uppercase tracking-wider text-rw-moss border-b border-rw-moss/40 hover:text-rw-clay">Library: {plantName}</Link>}
    {e.recordings?.length > 0 && (
      <div className="mt-4 space-y-3">
        {e.recordings.map((r, i) => (
          <div key={r.id} className="space-y-1.5">
            <AudioClip rec={r} testid={`journal-entry-${e.id}-recording-${i}`} />
            <VoiceBackup rec={r} testid={`journal-entry-${e.id}-backup-${i}`} onChange={(nr) => onRecChange(e, nr)} />
          </div>
        ))}
      </div>
    )}
  </article>
);

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [editing, setEditing] = useState(null);
  const [family, setFam] = useState(getFamily());
  const fileRef = useRef(null);
  const { data: plants } = useFetch("/plants");
  const reload = async () => setEntries(await listEntries());
  useEffect(() => { reload(); }, []);

  const save = async (e) => {
    const now = new Date().toISOString();
    await saveEntry({ ...e, id: e.id || crypto.randomUUID(), created_at: e.created_at || now, updated_at: now });
    setEditing(null);
    toast.success("Saved on this device");
    reload();
  };
  const remove = async (id) => {
    const entry = entries.find((x) => x.id === id);
    const online = (entry?.recordings || []).filter((r) => r.cloud);
    if (!window.confirm(online.length ? "Delete this entry and its recordings? The online copies will be removed too." : "Delete this entry and its recordings from this device?")) return;
    try { for (const r of online) await removeOnlineCopy(r); } catch { return toast.error("Could not remove the online copies. Try again."); }
    await deleteEntry(id);
    reload();
  };
  const changeRec = async (entry, rec) => {
    await saveEntry({ ...entry, recordings: entry.recordings.map((x) => (x.id === rec.id ? rec : x)), updated_at: new Date().toISOString() });
    reload();
  };
  const doExport = async () => {
    const blob = await exportJournal(family);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rootworks-journal-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Journal exported, recordings included");
  };
  const doImport = async (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    try {
      const r = await importJournal(f);
      if (r.family?.name && !family.name) { setFamily(r.family); setFam(r.family); }
      toast.success(`Imported ${r.count} entries${r.skipped ? `, kept ${r.skipped} newer ones already on this device` : ""}`);
      reload();
    } catch (err) {
      toast.error(err.message || "Could not read that file");
    }
    ev.target.value = "";
  };
  const updateFamily = (name) => { const f = { ...family, name }; setFam(f); setFamily(f); };
  const plantName = (slug) => plants?.find((p) => p.slug === slug)?.name;

  return (
    <>
      <PageHead tag="Family journal" title={family.name ? `The ${family.name} family journal` : "Your family journal"}>
        Record what was done, who taught it and the story behind it, and keep an elder telling it in their own voice.
      </PageHead>
      <div className="max-w-5xl mx-auto px-5 sm:px-8">
        <div data-testid="journal-privacy-note" className="flex items-start gap-3 bg-rw-mosslight border border-rw-moss/20 p-5 text-sm">
          <Lock className="w-4 h-4 text-rw-moss mt-0.5 shrink-0" />
          <p>Your journal and recordings are kept <strong>only in this browser on this device</strong>. Rootworks never receives them. Clearing your browser data erases them, so export a copy regularly. You can choose to back up a single voice online for the printed book. <Link to="/privacy" className="underline underline-offset-2">Privacy</Link></p>
        </div>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <Field label="Family name"><input data-testid="journal-family-name-input" value={family.name} onChange={(e) => updateFamily(e.target.value)} placeholder="e.g. Grant" className={`${inputCls} w-56`} /></Field>
          <div className="flex flex-wrap gap-2 ml-auto">
            <button data-testid="journal-export-json-button" onClick={doExport} disabled={!entries.length} className="inline-flex items-center gap-2 border border-rw-line bg-rw-paper px-4 py-2.5 rounded-full text-sm font-medium hover:border-rw-moss disabled:opacity-40 transition-colors"><Download className="w-4 h-4" /> Export</button>
            <button data-testid="journal-import-button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 border border-rw-line bg-rw-paper px-4 py-2.5 rounded-full text-sm font-medium hover:border-rw-moss transition-colors"><Upload className="w-4 h-4" /> Import</button>
            <input ref={fileRef} data-testid="journal-import-input" type="file" accept="application/json,.json" onChange={doImport} className="hidden" />
            <Link to="/book" data-testid="journal-make-book-link" className="inline-flex items-center gap-2 border border-rw-line bg-rw-paper px-4 py-2.5 rounded-full text-sm font-medium hover:border-rw-moss transition-colors"><BookMarked className="w-4 h-4" /> Family book</Link>
          </div>
        </div>

        <div className="mt-10">
          {editing ? (
            <EntryForm initial={editing} plants={plants} onSave={save} onCancel={() => setEditing(null)} />
          ) : (
            <button data-testid="journal-new-entry-button" onClick={() => setEditing({ ...BLANK })} className="w-full border-2 border-dashed border-rw-line py-8 text-rw-muted hover:border-rw-moss hover:text-rw-moss transition-colors inline-flex items-center justify-center gap-2 font-semibold"><Plus className="w-5 h-5" /> New journal entry</button>
          )}
        </div>

        <div className="mt-10 space-y-5">
          {entries.map((e) => <EntryCard key={e.id} e={e} plantName={plantName(e.plant)} onEdit={() => setEditing(e)} onDelete={() => remove(e.id)} onRecChange={changeRec} />)}
          {!entries.length && !editing && <p data-testid="journal-empty-state" className="text-center text-rw-subtle py-10 font-serif italic">No entries yet. The first story is often the one you heard most.</p>}
        </div>
      </div>
    </>
  );
}
