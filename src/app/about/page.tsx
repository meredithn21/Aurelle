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
    </div>
  );
}
