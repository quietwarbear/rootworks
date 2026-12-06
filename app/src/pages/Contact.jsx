export default function Contact() {
  return (
    <section className="about">
      <h1>Contact &amp; corrections</h1>
      <p className="lede">Help us improve Rootworks and give cultural knowledge the care and credit it deserves.</p>
      <h2>Email support</h2>
      <p>For Rootworks support, content corrections, or attribution questions, email our Ubuntu Markets team. No GitHub account is needed.</p>
      <p><a className="button" href="mailto:contact@ubuntu-markets.org?subject=Rootworks%20support">contact@ubuntu-markets.org</a></p>
      <p>Include the page link and a short description of your question. Your journal stays in your browser; this email link does not attach entries or backups.</p>
      <h2>Public reports and suggestions</h2>
      <p>Use our project’s GitHub issue tracker for app problems, missing source details, attribution corrections, and suggestions. A GitHub account is needed to submit a report.</p>
      <p><a className="button" href="https://github.com/quietwarbear/rootworks/issues/new">Open a public report on GitHub</a></p>
      <p className="privacy-note">Reports on GitHub are public. Do not include journal entries, backups, private family information, or personal contact details. This link does not attach or send anything from your journal.</p>
      <h2>What to include</h2>
      <ul>
        <li>For an app problem: the page, what you expected, and what happened. Include your browser name if you know it.</li>
        <li>For a content correction: the page link, the wording in question, and a published source or public reference we can review.</li>
        <li>For attribution: the public credit that needs attention. Do not share another person’s private information.</li>
      </ul>
      <p>You can also <a href="https://github.com/quietwarbear/rootworks/issues">browse existing reports</a> before opening a new one.</p>
    </section>
  );
}
