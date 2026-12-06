import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Cloud, CloudOff, Loader2 } from "lucide-react";
import { API, errorText } from "@/lib/api";

export async function removeOnlineCopy(rec) {
  if (!rec.cloud) return;
  try {
    await axios.delete(`${API}/voice/${rec.cloud.token}`, { headers: { "X-Delete-Key": rec.cloud.delete_key } });
  } catch (e) {
    if (e?.response?.status !== 404) throw e;
  }
}

export const VoiceBackup = ({ rec, onChange, testid }) => {
  const [busy, setBusy] = useState(false);
  const on = !!rec.cloud;
  const toggle = async () => {
    const ask = on
      ? "Remove the online copy? The code in any printed book will stop playing this voice."
      : "Back up this voice online? Anyone holding the printed book's code will be able to play it. You can remove it at any time.";
    if (!window.confirm(ask)) return;
    setBusy(true);
    try {
      if (on) {
        await removeOnlineCopy(rec);
        const { cloud, ...rest } = rec;
        await onChange(rest);
        toast.success("Online copy removed");
      } else {
        const form = new FormData();
        form.append("file", new File([rec.blob], "voice", { type: rec.blob.type || rec.mime }));
        form.append("label", rec.label || "");
        form.append("duration", String(rec.duration || 0));
        const r = await axios.post(`${API}/voice`, form);
        await onChange({ ...rec, cloud: { ...r.data, at: new Date().toISOString() } });
        toast.success("Backed up. The book code now plays on any phone.");
      }
    } catch (e) {
      toast.error(errorText(e));
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <button type="button" data-testid={testid} onClick={toggle} disabled={busy} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-colors disabled:opacity-50 ${on ? "border-rw-moss text-rw-moss bg-rw-mosslight" : "border-rw-line text-rw-muted hover:border-rw-moss hover:text-rw-moss"}`}>
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : on ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
        {on ? "Backed up online · remove copy" : "Back up so the book code plays anywhere"}
      </button>
      <Link to="/privacy" data-testid={`${testid}-privacy`} className="text-rw-subtle underline underline-offset-2 hover:text-rw-moss">How this works</Link>
    </div>
  );
};
