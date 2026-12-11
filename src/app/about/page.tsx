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
          <h2 className="pt-2 text-3xl font-semibold">Future features</h2>
          <p>
            Two membership rules are planned but not switched on yet. They need membership numbers, which go beyond what a public chapter page shows, so they wait until the
            association confirms them.
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <span className="font-semibold">New member recognition:</span> when new members in the last 30 days make up a large share of a chapter, Aurelle would draft a
              congratulations note.
            </li>
            <li>
              <span className="font-semibold">Membership support:</span> when a chapter’s total membership is down and no one has joined in 30 days, Aurelle would suggest a friendly check-in and an
              offer to help welcome prospective members.
            </li>
          </ul>
          <p>
            <a href="https://www.linkedin.com/in/mnewman21/" target="_blank" rel="noopener noreferrer" className="font-semibold text-plum underline underline-offset-4">
              Say hello to Meredith on LinkedIn ↗
            </a>
          </p>
        </div>
      </Card>
    </div>
  );
}
