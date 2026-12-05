const LABELS = {
  practitioner: 'Practitioner',
  elder: 'Elder',
  publication: 'Publication',
  oral_history: 'Oral history',
};

export default function Sources({ sources }) {
  const list = (sources || []).filter((s) => s && (s.citation || typeof s === 'string'));
  if (!list.length) return null;
  return (
    <ul className="sources">
      {list.map((s, i) =>
        typeof s === 'string' ? (
          <li key={i}>{s}</li>
        ) : (
          <li key={i}>
            {s.type && <span className="tag">{LABELS[s.type] || s.type}</span>} {s.citation}
          </li>
        ),
      )}
    </ul>
  );
}
