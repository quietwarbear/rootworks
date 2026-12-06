import { PageHead } from "@/components/EntryBits";

const SECTIONS = [
  ["Your family journal stays on your device", "Everything you write in the Family Journal, and every voice you record, is saved only in this browser on this device. Rootworks does not receive it, cannot read it and cannot recover it. Clearing your browser's site data erases it, so use Export to keep a copy somewhere safe."],
  ["Backing up a voice is your choice, one recording at a time", "If you choose \"Back up so the book code plays anywhere\" on a recording, that one audio file and its short label (for example \"Grandma Ruth on life everlasting\") are uploaded to Rootworks' storage. Nothing else from the journal is sent: not the story, names, places or other recordings."],
  ["Who can listen to a backed-up voice", "Each backed-up voice gets a long secret link, printed as a code in your family book. Anyone who has that code or link can play the recording. It is not listed or searchable anywhere on the site. Treat the printed book like a family photo album: share it with people you trust."],
  ["How to remove a voice", "Open the entry in your Family Journal and press \"Backed up online · remove copy\". The link stops working straight away, and codes already printed will no longer play. Deleting the recording or the entry from your journal removes the online copy too. After removal the audio file can no longer be reached by anyone through Rootworks; it remains only in Rootworks' closed storage, which has no public access, until it is cleared from there."],
  ["The library and the editor", "Reading the library, the lineage notes and the map needs no account and sets no tracking. Only Rootworks editors sign in. Their sign-in is handled by our sign-in provider, and Rootworks stores only an account ID and editor role."],
  ["What we never do", "We never sell or share family recordings, never use them to train software, and never show them on a public page. There is no social feed."],
  ["Questions", "If you want a backed-up voice removed and no longer have the journal it came from, write to hodari@ubuntu-village.org with the link or a photo of the printed code, and we will remove it."],
];

export default function Privacy() {
  return (
    <>
      <PageHead tag="Privacy" title="What Rootworks keeps, and what stays with you">Plain words about your family's stories and voices.</PageHead>
      <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-10">
        {SECTIONS.map(([t, b], i) => (
          <section key={t} data-testid={`privacy-section-${i}`} className="border-t border-rw-line pt-6">
            <h2 className="font-serif text-xl sm:text-2xl font-bold">{t}</h2>
            <p className="text-rw-muted leading-relaxed mt-3">{b}</p>
          </section>
        ))}
        <p className="text-xs text-rw-subtle">Last updated December 2026. Rootworks may update this page; changes will be shown here.</p>
      </div>
    </>
  );
}
