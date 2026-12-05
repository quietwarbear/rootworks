// Renders plain text with blank-line paragraphs. No HTML from content is ever injected.
export default function Prose({ text }) {
  if (!text) return null;
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, i) => <p key={i}>{p}</p>);
}
