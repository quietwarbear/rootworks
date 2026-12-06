import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Show } from "@clerk/react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useFetch, errorText } from "@/lib/api";
import { useMe, useAuthedAxios } from "@/lib/useMe";
import { useClerkReady } from "@/lib/theme";
import { PageHead } from "@/components/EntryBits";
import { PlantForm, LineageForm, RegionForm } from "@/components/EditorForms";
import { useRegions } from "@/lib/regions";

const Tab = ({ active, onClick, children, testid }) => (
  <button data-testid={testid} onClick={onClick} className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${active ? "border-rw-clay text-rw-ink" : "border-transparent text-rw-muted hover:text-rw-moss"}`}>{children}</button>
);

const Row = ({ title, sub, status, onEdit, onDelete, testid }) => (
  <div data-testid={testid} className="flex items-center gap-4 py-3.5 border-b border-rw-line">
    <div className="flex-1 min-w-0"><p className="font-serif font-bold truncate">{title}</p><p className="text-xs text-rw-subtle truncate">{sub}</p></div>
    <span className={`rw-tag whitespace-nowrap ${status.startsWith("draft") ? "text-rw-clay" : "text-rw-moss"}`}>{status}</span>
    <button data-testid={`${testid}-edit`} onClick={onEdit} className="p-2 text-rw-subtle hover:text-rw-moss" aria-label="Edit"><Pencil className="w-4 h-4" /></button>
    <button data-testid={`${testid}-delete`} onClick={onDelete} className="p-2 text-rw-subtle hover:text-rw-clay" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
  </div>
);

const People = () => {
  const call = useAuthedAxios();
  const [data, setData] = useState(null);
  const load = async () => setData((await call("get", "/users")).data);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load().catch((e) => toast.error(errorText(e))); }, []);
  const change = async (uid, role) => {
    try { await call("patch", `/users/${uid}/role`, { role }); load(); } catch (e) { toast.error(errorText(e)); }
  };
  return (
    <div data-testid="editor-people">
      <p className="text-sm text-rw-muted mb-4">People who have signed in. Editors (admin) can add and change library entries.</p>
      {data?.users.map((u) => (
        <div key={u.user_id} className="flex items-center gap-4 py-3 border-b border-rw-line text-sm">
          <span className="flex-1 font-mono text-xs truncate">{u.user_id}</span>
          <select data-testid={`people-role-${u.user_id}`} value={u.role} onChange={(e) => change(u.user_id, e.target.value)} className="bg-rw-paper border border-rw-line px-2 py-1">
            {data.roles.map((r) => <option key={r} value={r}>{r === "admin" ? "editor (admin)" : "member"}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
};

const Workspace = () => {
  const [tab, setTab] = useState("plants");
  const [editing, setEditing] = useState(null);
  const [v, setV] = useState(0);
  const call = useAuthedAxios();
  const { data: plants } = useFetch("/plants", [v]);
  const [notes, setNotes] = useState(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { call("get", "/editor/lineage").then((r) => setNotes(r.data)).catch((e) => toast.error(errorText(e))); }, [v]);
  const { regions, reload: reloadRegions } = useRegions();
  const kind = { plants: "plants", lineage: "lineage", regions: "regions" }[tab];
  const keyOf = (x) => (tab === "regions" ? x.id : x.slug);

  const save = async (body) => {
    try {
      const key = keyOf(editing);
      await call(key ? "put" : "post", key ? `/${kind}/${key}` : `/${kind}`, body);
      toast.success("Saved");
      setEditing(null);
      setV(v + 1);
      if (tab === "regions") reloadRegions();
    } catch (e) { toast.error(errorText(e)); }
  };
  const remove = async (slug) => {
    if (!window.confirm("Delete this entry from the library for everyone?")) return;
    try { await call("delete", `/${kind}/${slug}`); setV(v + 1); if (tab === "regions") reloadRegions(); } catch (e) { toast.error(errorText(e)); }
  };

  if (editing) {
    if (tab === "plants") return <PlantForm initial={editing} notes={notes || []} onSave={save} onCancel={() => setEditing(null)} />;
    if (tab === "regions") return <RegionForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />;
    return <LineageForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />;
  }
  const progress = (x, total) => `${x.status} · ${(x.review_checks || []).length}/${total} checked`;

  return (
    <>
      <div className="flex items-center gap-2 border-b border-rw-line mb-6">
        <Tab active={tab === "plants"} onClick={() => setTab("plants")} testid="editor-tab-plants">Plants ({plants?.length ?? 0})</Tab>
        <Tab active={tab === "lineage"} onClick={() => setTab("lineage")} testid="editor-tab-lineage">Lineage ({notes?.length ?? 0})</Tab>
        <Tab active={tab === "regions"} onClick={() => setTab("regions")} testid="editor-tab-regions">Regions ({regions.length})</Tab>
        <Tab active={tab === "people"} onClick={() => setTab("people")} testid="editor-tab-people">People</Tab>
        {tab !== "people" && <button data-testid="editor-new-entry-button" onClick={() => setEditing({})} className="ml-auto mb-2 inline-flex items-center gap-1.5 bg-rw-moss text-rw-bg px-4 py-2 rounded-full text-sm font-semibold hover:bg-rw-mossdark"><Plus className="w-4 h-4" /> New</button>}
      </div>
      {tab === "plants" && plants?.map((p) => <Row key={p.slug} testid={`editor-plant-${p.slug}`} title={p.name} sub={p.botanical_name} status={progress(p, 5)} onEdit={() => setEditing(p)} onDelete={() => remove(p.slug)} />)}
      {tab === "lineage" && notes?.map((n) => <Row key={n.slug} testid={`editor-lineage-${n.slug}`} title={n.title} sub={n.summary} status={progress(n, 4)} onEdit={() => setEditing(n)} onDelete={() => remove(n.slug)} />)}
      {tab === "regions" && regions.map((r) => <Row key={r.id} testid={`editor-region-${r.id}`} title={r.name} sub={r.description} status={r.in_tour ? `tour stop ${r.tour_order}` : "not in tour"} onEdit={() => setEditing(r)} onDelete={() => remove(r.id)} />)}
      {tab === "people" && <People />}
    </>
  );
};

const Gate = () => {
  const me = useMe();
  const ready = useClerkReady();
  if (!ready) return <p data-testid="editor-unavailable" className="text-rw-muted">Editor sign-in is unavailable right now. Please try again later.</p>;
  if (!me) return <p className="text-rw-muted">Checking your access…</p>;
  if (me.role !== "admin") return <p data-testid="editor-no-access" className="text-rw-muted">Your account does not have editor access. Ask the site owner to make you an editor.</p>;
  return <Workspace />;
};

export default function Editor() {
  const ready = useClerkReady();
  return (
    <>
      <PageHead tag="Private editor" title="Library editor">Every entry needs at least one source and a safety note. Write uses as history; phrases that read as health claims are refused.</PageHead>
      <div className="max-w-5xl mx-auto px-5 sm:px-8">
        {!ready ? <Gate /> : <SignedArea />}
      </div>
    </>
  );
}

const SignedArea = () => (
  <>
        <Show when="signed-in"><Gate /></Show>
        <Show when="signed-out">
          <div data-testid="editor-signed-out" className="bg-rw-paper border border-rw-line p-8">
            <p>The editor is for Rootworks curators only.</p>
            <Link to="/sign-in" data-testid="admin-login-button" className="inline-block mt-5 bg-rw-moss text-rw-bg px-6 py-3 rounded-full text-sm font-semibold">Editor sign in</Link>
          </div>
        </Show>
  </>
);
