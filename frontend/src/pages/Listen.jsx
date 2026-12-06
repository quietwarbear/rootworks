import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Mic } from "lucide-react";
import axios from "axios";
import { listEntries } from "@/lib/journalDb";
import { API } from "@/lib/api";
import { AudioClip } from "@/components/VoiceRecorder";

// Opened from a code in the printed book. Plays only if this device holds the family journal.
const CloudListen = ({ token }) => {
  const [meta, setMeta] = useState(undefined);
  useEffect(() => { axios.get(`${API}/voice/${token}`).then((r) => setMeta(r.data)).catch(() => setMeta(null)); }, [token]);
  if (meta === undefined) return <p className="max-w-2xl mx-auto px-5 py-24 text-rw-muted">Opening the recording…</p>;
  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 rw-rise">
      <span className="rw-tag text-rw-clay flex items-center gap-2"><Mic className="w-4 h-4" /> From a Rootworks family book</span>
      {meta ? (
        <div data-testid="listen-cloud-found">
          <h1 className="font-serif font-black text-4xl sm:text-5xl mt-4 leading-tight">{meta.label || "A family voice"}</h1>
          <audio data-testid="listen-cloud-audio" controls src={`${API}/voice/${token}/audio`} className="w-full mt-10" />
          <p className="text-xs text-rw-subtle mt-6">Shared by a family through their printed book. Please keep it within the family.</p>
        </div>
      ) : (
        <div data-testid="listen-cloud-missing">
          <h1 className="font-serif font-black text-3xl sm:text-4xl mt-4 leading-tight">This voice is no longer shared online</h1>
          <p className="text-rw-muted mt-5 leading-relaxed">The family has removed the online copy, or the link is incomplete. They still keep it in their own journal.</p>
        </div>
      )}
    </div>
  );
};

export default function Listen() {
  const { token } = useParams();
  return token ? <CloudListen token={token} /> : <LocalListen />;
}

function LocalListen() {
  const { entryId, recId } = useParams();
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    listEntries().then((all) => {
      const entry = all.find((e) => e.id === entryId);
      setState({ loading: false, entry, rec: entry?.recordings?.find((r) => r.id === recId) });
    }).catch(() => setState({ loading: false }));
  }, [entryId, recId]);

  if (state.loading) return <p className="max-w-2xl mx-auto px-5 py-24 text-rw-muted">Opening the recording…</p>;
  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 rw-rise">
      <span className="rw-tag text-rw-clay flex items-center gap-2"><Mic className="w-4 h-4" /> From the family book</span>
      {state.rec ? (
        <div data-testid="listen-found">
          <h1 className="font-serif font-black text-4xl sm:text-5xl mt-4 leading-tight">{state.entry.title}</h1>
          {state.entry.taught_by && <p className="text-rw-moss mt-3">Taught by {state.entry.taught_by}{state.entry.relation && `, ${state.entry.relation}`}</p>}
          <div className="mt-10"><AudioClip rec={state.rec} testid="listen-audio" /></div>
        </div>
      ) : (
        <div data-testid="listen-not-here">
          <h1 className="font-serif font-black text-3xl sm:text-4xl mt-4 leading-tight">This voice is kept in a family journal on another device</h1>
          <p className="text-rw-muted mt-5 leading-relaxed">Rootworks never stores family recordings online. To play it, scan this code with the phone or computer that holds the journal, or import the family's journal export on this device first.</p>
          <Link to="/journal" data-testid="listen-open-journal" className="inline-block mt-8 bg-rw-moss text-rw-bg px-6 py-3 rounded-full text-sm font-semibold">Open the journal to import</Link>
        </div>
      )}
    </div>
  );
}
