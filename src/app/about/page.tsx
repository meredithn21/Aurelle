import { Card } from "@/components/ui";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-5xl font-semibold">About Aurelle</h1>
      <Card>
        <div className="space-y-4 text-lg">
          <p>
            Aurelle helps association staff see where every chapter stands each Monday, and where their help matters most. It reads public chapter pages, flags things worth a
            look, and drafts a friendly check-in. A person always decides what gets sent.
          </p>
          <p>
            Meredith Newman built Aurelle for MKTG 6258, AI Applications in Marketing Strategy (Fall 2026), as her independent AI venture project.
          </p>
          <p>
            Everything here is simulated. The Ice Cream Association of America, its chapters, people and data are made up, and nothing is ever sent. The flags and drafts for Nov
            9 to Dec 7 come from real runs of the Aurelle pipeline against that fictional site.
          </p>
          <p>
            <a href="https://www.linkedin.com/in/mnewman21/" target="_blank" rel="noopener noreferrer" className="font-semibold text-plum underline underline-offset-4">
              Say hello to Meredith on LinkedIn ↗
            </a>
          </p>
        </div>
      </Card>
      <Card>
        <div className="space-y-4 text-lg">
          <h2 className="text-3xl font-semibold">Opportunities for future enhancement</h2>
          <p>These were left out of the demo on purpose, or aren&apos;t built yet.</p>

          <h3 className="pt-2 text-2xl font-semibold">Left out for now</h3>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <span className="font-semibold">AI-set priority or urgency.</span> Today, rules produce the flags and staff decide what matters, so flags are listed by date with no
              score. Aurelle could rank them later, once staff trust the flags.
            </li>
            <li>
              <span className="font-semibold">Membership trends.</span> Not very useful for ICAA, because drops happen mostly once a year, when members don&apos;t renew. It could
              help organizations with anniversary or monthly renewals, where membership moves both ways.
            </li>
            <li>
              <span className="font-semibold">Two proposed membership rules.</span> Recognition when new members in the last 30 days reach 5% of a chapter, and support when
              membership drops 1.5% with no new members. Both stay proposed until the association confirms them.
            </li>
          </ul>

          <h3 className="pt-2 text-2xl font-semibold">Not built yet</h3>
          <ul className="list-disc space-y-2 pl-6">
            <li>A production drafting model. Claude wrote the drafts in the replay; a real model would need the same quote checks and the same draft label.</li>
            <li>A scheduler and email delivery for the Monday briefing.</li>
            <li>A real review screen to approve, edit and reject drafts. This site only simulates it.</li>
            <li>A data freshness view, so staff can see how recently each page was read. It&apos;s written but not yet part of the pipeline.</li>
            <li>
              A check on claims that something is missing. Today&apos;s checker confirms quotes, dates, the label, recipients and banned wording, but it can&apos;t catch a false
              &quot;no named leaders&quot; when a secretary signs the welcome note. A future check could search the stored pages before allowing that kind of claim.
            </li>
            <li>The association&apos;s sign-off on the proposed rules before they ship.</li>
          </ul>

          <h3 className="pt-2 text-2xl font-semibold">Needed before Aurelle could scale</h3>
          <p>None of these has been tested yet.</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Accuracy on real chapter pages. The 25-case test used synthetic pages only.</li>
            <li>Real staff using it week to week.</li>
            <li>A second association running a pilot.</li>
          </ul>

          <h3 className="pt-2 text-2xl font-semibold">Ideas to explore</h3>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              Chapters sending evidence by email. The association could have an Aurelle address that chapters add to their regular all-member mailing. Here, staff enter evidence
              themselves.
            </li>
            <li>Other sectors with volunteer-run local groups. Component relations is the first market; reaching beyond it is a hypothesis, not a result.</li>
          </ul>

          <h3 className="pt-2 text-2xl font-semibold">Privacy rules that carry forward</h3>
          <ul className="list-disc space-y-2 pl-6">
            <li>Aurelle reads public chapter pages only.</li>
            <li>No real member data goes into any AI tool.</li>
            <li>No keys, passwords or other secrets in code, slides or recordings.</li>
            <li>The test answer key and update files stay out of anything the reporting agent can read.</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
