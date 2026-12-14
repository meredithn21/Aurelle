import { Card } from "@/components/ui";

const NEXT: { name: string; text: string }[] = [
  { name: "Priority that fits your team", text: "Once your staff trust the flags, Aurelle can suggest a priority for each one, if you'd like; today flags are simply listed by date." },
  { name: "Membership trends", text: "Organizations with anniversary or monthly renewals can watch membership move both ways, all in one view." },
  { name: "Recognition and support flags", text: "Aurelle will help you celebrate chapters that are growing and reach out to chapters that are shrinking." },
  { name: "A Monday briefing in your inbox", text: "The weekly briefing and its drafts arrive on schedule, ready to review with your morning coffee." },
  { name: "Freshness at a glance", text: "See how recently Aurelle read each chapter page, so you always know how current the picture is." },
  { name: "Evidence by email", text: "Chapters add an Aurelle address to their regular member mailing, and the news shows up right in the chapter's Events tab." },
  { name: "Ask Aurelle", text: "Ask a question about any chapter and get an answer with the quote and source behind it; it only reads, and never sends anything." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-5xl font-semibold">About Aurelle</h1>
      <Card>
        <div className="space-y-4 text-lg">
          <p>
            Aurelle helps component relations staff in professional associations see where every chapter stands each Monday, and where their help matters most. It reads
            public chapter webpages and social media, flags things worth a look, and drafts a friendly check-in.
          </p>
          <p>
            This helps the association take a proactive posture towards supporting volunteer-led chapters, rather than reacting only when a chapter has reached out for
            support. Relationships between volunteers and staff are invaluable, so nothing is automatically sent - staff always reviews the draft to determine whether to
            approve, revise, or reject.
          </p>
          <p>
            Everything here is simulated: the{" "}
            <a href="https://chapterintel.vercel.app" target="_blank" rel="noopener noreferrer" className="font-semibold text-plum underline underline-offset-4">
              Ice Cream Association of America
            </a>
            , its chapters, people and data are made up, and nothing is ever sent.
          </p>
        </div>
      </Card>
      <Card title="What's Next for Aurelle">
        <h3 className="-mt-3 text-sm font-semibold uppercase tracking-wide text-plum">Opportunities for Future Enhancement</h3>
        <hr className="mt-2 mb-4 border-line" />
        <ul className="gap-x-8 md:columns-2">
          {NEXT.map((n) => (
            <li key={n.name} className="mb-3 break-inside-avoid last:mb-0">
              <span className="font-semibold text-plum">{n.name}:</span> {n.text}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <p className="text-lg">
          Meredith Newman built Aurelle for MKTG 6258, AI Applications in Marketing Strategy (Fall 2026), as her independent AI venture project.{" "}
          <a href="https://www.linkedin.com/in/mnewman21/" target="_blank" rel="noopener noreferrer" className="font-semibold text-plum underline underline-offset-4">
            Say hello to Meredith on LinkedIn ↗
          </a>
        </p>
      </Card>
    </div>
  );
}
