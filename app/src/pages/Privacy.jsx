import { Link } from 'react-router-dom';
export default function Privacy() {
  return <section className="about"><h1>Your journal and privacy</h1>
    <h2>Saved in this browser</h2><p>Your entries, recovery draft, and Recently deleted entries are stored in this browser profile. They are not sent to Rootworks. Anyone with access to that profile may be able to read them; storage is not encrypted by the app.</p>
    <h2>Keep a copy</h2><p>Clearing browser data can erase your journal. Export backup includes saved and Recently deleted entries. Download draft saves your unfinished entry separately. Keep these files somewhere you trust.</p>
    <h2>Printing and sharing</h2><p>The family book uses saved entries only. It leaves out drafts and Recently deleted entries. Printing and Save as PDF use your browser. You decide who receives a printed book, PDF, or backup.</p>
    <h2>Private editorial review</h2><p>The library editor is separate from your family journal. The site uses Clerk to display your sign-in status across pages, and the editor uses that session for private access. When configured, it uses Clerk for sign-in and stores submitted library edits, review notes, revisions, and reviewer identity on the private review service. Authorized reviewers can access those records. Reviewing does not publish them. Unsaved editor text lasts only while the form is open; a downloaded working copy is your responsibility to keep private.</p>
    <h2>Appearance and contact</h2><p>Your appearance preference is also saved in this browser. Emailing support shares only what you choose to send; the contact link does not attach your journal. GitHub reports are public. See <Link to="/contact">Contact &amp; corrections</Link>.</p>
    <p>Rootworks does not currently offer account sync or cloud audio backups. This page describes the current app’s handling of journal data.</p>
  </section>;
}
