import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";

export const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const AudioClip = ({ rec, onDelete, testid }) => {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(rec.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [rec.blob]);
  return (
    <div data-testid={testid} className="flex flex-wrap items-center gap-3 bg-rw-surface border border-rw-line px-3 py-2">
      <span className="text-xs font-medium min-w-[120px]">{rec.label || "Recording"} <span className="text-rw-subtle font-mono">· {fmt(rec.duration || 0)}</span></span>
      {url && <audio controls src={url} className="h-8 flex-1 min-w-[200px]" />}
      {onDelete && <button type="button" data-testid={`${testid}-delete`} onClick={onDelete} className="p-1.5 text-rw-subtle hover:text-rw-clay" aria-label="Delete recording"><Trash2 className="w-4 h-4" /></button>}
    </div>
  );
};

export const VoiceRecorder = ({ onRecorded, onBusy = () => {} }) => {
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const [label, setLabel] = useState("");
  const [err, setErr] = useState("");
  const mr = useRef(null);
  const timer = useRef(null);
  const start = useRef(0);
  useEffect(() => () => {
    clearInterval(timer.current);
    if (mr.current?.state === "recording") { mr.current.onstop = null; mr.current.stop(); mr.current.stream.getTracks().forEach((t) => t.stop()); }
  }, []);

  const begin = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        onRecorded({ id: crypto.randomUUID(), label: label.trim() || "Voice recording", blob, mime: blob.type, duration: (Date.now() - start.current) / 1000, created_at: new Date().toISOString() });
        setLabel("");
        if (mr.current === rec) onBusy(false);
      };
      rec.start();
      mr.current = rec;
      start.current = Date.now();
      setSecs(0);
      timer.current = setInterval(() => setSecs((Date.now() - start.current) / 1000), 250);
      setRecording(true);
      onBusy(true);
    } catch {
      setErr("The microphone could not be opened. Allow microphone access in your browser to record.");
    }
  };
  const end = () => {
    clearInterval(timer.current);
    mr.current?.stop();
    setRecording(false);
  };

  return (
    <div className="border border-dashed border-rw-line p-4 bg-rw-paper">
      <div className="flex flex-wrap items-center gap-3">
        <input data-testid="journal-recording-label-input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Who is speaking? e.g. Grandma Ruth on life everlasting" className="flex-1 min-w-[220px] bg-transparent border-b border-rw-line px-1 py-2 text-sm focus:outline-none focus:border-rw-moss" />
        {!recording ? (
          <button type="button" data-testid="journal-record-audio-button" onClick={begin} className="inline-flex items-center gap-2 bg-rw-clay text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-rw-claydark transition-colors"><Mic className="w-4 h-4" /> Record a voice</button>
        ) : (
          <button type="button" data-testid="journal-stop-audio-button" onClick={end} className="inline-flex items-center gap-2 bg-rw-ink text-white px-4 py-2 rounded-full text-sm font-semibold"><span className="w-2.5 h-2.5 rounded-full bg-red-500 rw-recording" /> <Square className="w-3.5 h-3.5" /> Stop · {fmt(secs)}</button>
        )}
      </div>
      {err && <p data-testid="journal-recording-error" className="text-xs text-rw-clay mt-2">{err}</p>}
    </div>
  );
};
