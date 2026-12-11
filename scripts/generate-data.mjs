// Builds /data/*.json for the Aurelle demo.
// Real replay flags and drafts come from data/replay/output_*.json (Nov 9 to Dec 7, 2026).
// Everything else is simulated with a fixed seed, so every run gives the same output.
// Run: node scripts/generate-data.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "data");
const TEST_SITE = "https://chapterintel.vercel.app";
const TODAY = "2026-12-07";
const RESPONSE_RATE = 0.5;

// ---------- seeded random ----------
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261207);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const chance = (p) => rng() < p;

// ---------- dates ----------
const d = (s) => new Date(s + "T12:00:00Z");
const iso = (dt) => dt.toISOString().slice(0, 10);
const addDays = (s, n) => iso(new Date(d(s).getTime() + n * 86400000));
const diffDays = (a, b) => Math.round((d(a) - d(b)) / 86400000);
const monthOf = (s) => Number(s.slice(5, 7));

const MULT = { 1: 1.0, 2: 1.0, 3: 1.1, 4: 1.1, 5: 0.7, 6: 0.5, 7: 0.45, 8: 1.5, 9: 1.7, 10: 1.2, 11: 1.1, 12: 0.9 };

// ---------- chapters ----------
const CHAPTERS = [
  { id: "buffalo", name: "Buffalo", style: "steady" },
  { id: "colorado-springs", name: "Colorado Springs", style: "quiet" },
  { id: "duluth", name: "Duluth", style: "seasonal" },
  { id: "greater-rochester", name: "Greater Rochester", style: "seasonal" },
  { id: "madison", name: "Madison", style: "quiet" },
  { id: "newark", name: "Newark", style: "steady" },
  { id: "north-dakota", name: "North Dakota", style: "quiet" },
  { id: "northern-vermont", name: "Northern Vermont", style: "seasonal" },
  { id: "virginia-commonwealth", name: "Virginia Commonwealth", style: "seasonal" },
  { id: "wichita", name: "Wichita", style: "steady" },
];
const chapterName = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.name]));
const email = (id) => `${id}@icaa.org`;
const pageUrl = (id) => `${TEST_SITE}/chapters/${id}`;

// Windows where simulated chapter communications may appear. These keep the
// simulated history in line with the real replay flags for Nov 9 to Dec 7.
const COMMS_WINDOWS = {
  buffalo: [["2026-01-05", "2026-12-04"]],
  newark: [["2026-01-05", "2026-12-04"]],
  wichita: [["2026-01-05", "2026-12-04"]],
  duluth: [["2026-01-05", "2026-09-27"]],
  "virginia-commonwealth": [["2026-01-05", "2026-09-19"]],
  "northern-vermont": [["2026-01-05", "2026-09-14"]],
  "greater-rochester": [["2026-01-05", "2026-08-25"]],
  "north-dakota": [["2026-01-05", "2026-04-30"]],
  "colorado-springs": [],
  madison: [],
};
const EVENT_WINDOWS = {
  buffalo: [["2026-01-08", "2026-11-28"]],
  newark: [["2026-01-08", "2026-11-05"]],
  wichita: [["2026-01-08", "2026-11-05"]],
  duluth: [["2026-01-08", "2026-10-20"]],
  "virginia-commonwealth": [["2026-01-08", "2026-10-25"]],
  "northern-vermont": [["2026-01-08", "2026-10-30"]],
  "greater-rochester": [["2026-01-08", "2026-10-31"]],
  "north-dakota": [["2026-01-08", "2026-04-20"]],
  "colorado-springs": [["2026-01-08", "2026-04-10"]],
  madison: [["2026-01-08", "2026-03-31"]],
};

const EVENT_TITLES = [
  "Spring churn social", "Food safety refresher", "Summer cone crawl", "Kickoff mixer",
  "Dairy farm field day", "Flavor pairing night", "Scoop shop tour", "Small business clinic",
  "Holiday pint swap", "New member coffee", "Frozen custard 101", "Waffle cone workshop",
  "Board meet and greet", "Sundae science night", "Back-to-school scoop social",
];
const NEWSLETTER_TITLES = ["The Monthly Scoop", "Chapter Churn", "Sprinkles", "The Cone Report"];
const MESSAGE_LINES = [
  "Thanks to everyone who came out last week. What a turnout!",
  "Mark your calendars: our next program is coming up soon.",
  "We are looking for two volunteers to help with check-in.",
  "Photos from our last social are posted on the chapter page.",
  "Welcome to our newest members. Say hello at the next meeting!",
  "Registration is open for our upcoming workshop.",
  "A quick reminder that dues renewals open this month.",
  "Our planning committee meets Thursday. All are welcome.",
];

function seasonFactor(style, month) {
  const m = MULT[month];
  if (style === "steady") return 1 + (m - 1) * 0.45;
  if (style === "seasonal") return Math.max(0.05, 1 + (m - 1) * 2.0);
  return m * 0.6;
}
function inWindows(date, windows) {
  return windows.some(([a, b]) => date >= a && date <= b);
}
// Seasonal chapters take a real summer break: nothing from mid-June until their August kickoff.
const SUMMER_BREAK = ["2026-06-12", "2026-08-09"];
const onBreak = (style, date) => style === "seasonal" && date >= SUMMER_BREAK[0] && date <= SUMMER_BREAK[1];

// ---------- communications (newsletters and chapter messages) ----------
let seq = 0;
const nid = (p) => `${p}${++seq}`;
const comms = [];
for (const ch of CHAPTERS) {
  const windows = COMMS_WINDOWS[ch.id];
  if (!windows.length) continue;
  const base = ch.style === "steady" ? 2.6 : ch.style === "seasonal" ? 2.0 : 1.2;
  for (let m = 1; m <= 12; m++) {
    const n = Math.round(base * seasonFactor(ch.style, m) + (rng() - 0.5));
    for (let i = 0; i < n; i++) {
      const day = 1 + Math.floor(rng() * 28);
      const date = `2026-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (!inWindows(date, windows) || onBreak(ch.style, date)) continue;
      const isNews = chance(0.35);
      comms.push({
        id: nid("c"),
        chapterId: ch.id,
        kind: isNews ? "Newsletter" : "Chapter message",
        title: isNews ? `${pick(NEWSLETTER_TITLES)}, ${new Date(date + "T12:00:00Z").toLocaleString("en-US", { month: "long", timeZone: "UTC" })} edition` : "Message to members",
        date,
        quote: isNews ? "News from your chapter, upcoming programs and member spotlights." : pick(MESSAGE_LINES),
      });
    }
  }
}
// Fixed communications that match the replay weeks.
const fixedComms = [
  ["greater-rochester", "Newsletter", "The Monthly Scoop, September edition", "2026-09-01", "Our fall kickoff is coming, and we cannot wait to see you there."],
  ["duluth", "Chapter message", "Message to members", "2026-09-27", "Thanks for a great summer. Fall planning starts now."],
  ["duluth", "Chapter message", "Message to members", "2026-11-18", "Message the chapter desk if you can help."],
  ["duluth", "Chapter message", "Message to members", "2026-12-03", "Opening-day readiness is next week. Bring a friend!"],
  ["virginia-commonwealth", "Chapter message", "Message to members", "2026-11-19", "Thank you for a lovely market day. More to come this winter."],
  ["virginia-commonwealth", "Newsletter", "Sprinkles, December edition", "2026-12-02", "Join us for the Holiday pint swap on Dec 15."],
  ["northern-vermont", "Newsletter", "The Cone Report, November edition", "2026-11-19", "Catch up on the latest 'scoop'!"],
  ["wichita", "Chapter message", "Message to members", "2026-11-12", "Still smiling about our Chapter of Distinction award."],
  ["wichita", "Chapter message", "Message to members", "2026-12-01", "Setup crew needed 4:45 p.m."],
  ["newark", "Newsletter", "Chapter Churn, December edition", "2026-12-01", "Holiday pint swap on Dec 19. Bring a pint, take a pint."],
];
for (const [chapterId, kind, title, date, quote] of fixedComms) comms.push({ id: nid("c"), chapterId, kind, title, date, quote });
comms.sort((a, b) => a.date.localeCompare(b.date));

// ---------- events ----------
const events = [];
for (const ch of CHAPTERS) {
  const windows = EVENT_WINDOWS[ch.id];
  const base = ch.style === "steady" ? 1.6 : ch.style === "seasonal" ? 1.4 : 0.7;
  const used = new Set();
  for (let m = 1; m <= 11; m++) {
    const n = Math.round(base * seasonFactor(ch.style, m) + (rng() - 0.5) * 0.8);
    for (let i = 0; i < n; i++) {
      const day = 3 + Math.floor(rng() * 24);
      const date = `2026-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (!inWindows(date, windows) || onBreak(ch.style, date)) continue;
      let t = pick(EVENT_TITLES);
      if (used.has(t + m)) continue;
      used.add(t + m);
      events.push({ id: nid("e"), chapterId: ch.id, title: `${ch.name}: ${t}`, date, status: "scheduled", lowPromotion: false, mentions: [] });
    }
  }
}
// Fixed events named in the replay flags, dated so the flags make sense.
const fixedEvents = [
  ["newark", "Newark: Seasonal flavor lab", "2026-11-14", "scheduled", true],
  ["newark", "Newark: The scoop on mentoring", "2026-11-18", "scheduled", true],
  ["newark", "Newark: Community freezer pantry", "2026-11-28", "scheduled", true],
  ["newark", "Newark: Better market days", "2026-12-03", "scheduled", true],
  ["newark", "Newark: A thoughtful year ahead", "2026-12-05", "scheduled", true],
  ["newark", "Newark: Holiday pint swap", "2026-12-19", "scheduled", false],
  ["duluth", "Duluth: A thoughtful year ahead", "2026-11-18", "scheduled", true],
  ["duluth", "Duluth: Opening-day readiness", "2026-12-12", "scheduled", false],
  ["virginia-commonwealth", "Virginia Commonwealth: Better market days", "2026-11-15", "scheduled", true],
  ["virginia-commonwealth", "Virginia Commonwealth: A thoughtful year ahead", "2026-12-05", "scheduled", true],
  ["virginia-commonwealth", "Virginia Commonwealth: Holiday pint swap", "2026-12-15", "scheduled", false],
  ["wichita", "Wichita: Welcoming every guest", "2026-11-13", "scheduled", true],
  ["wichita", "Wichita: Winter shop roundtable", "2026-12-05", "scheduled", true],
  ["wichita", "Wichita: Packaging with purpose", "2026-12-10", "cancelled", false],
  ["wichita", "Wichita: Year-end gathering", "2026-12-16", "scheduled", true],
  ["buffalo", "Buffalo: Welcoming every guest", null, "postponed", false],
  ["buffalo", "Buffalo: Welcoming every guest (rescheduled)", "2027-01-12", "scheduled", false],
  ["buffalo", "Buffalo: Winter scoop social", "2026-12-14", "scheduled", false],
  ["northern-vermont", "Northern Vermont: Pricing the small batch", "2026-11-26", "scheduled", true],
  ["greater-rochester", "Greater Rochester: Mentoring office hours", "2026-11-24", "scheduled", true],
  ["greater-rochester", "Greater Rochester: The scoop on mentoring", "2026-12-09", "scheduled", true],
];
for (const [chapterId, title, date, status, lowPromotion] of fixedEvents) {
  events.push({ id: nid("e"), chapterId, title, date, status, lowPromotion, mentions: [] });
}
// Mentions: where each event was promoted.
for (const ev of events) {
  if (ev.lowPromotion || ev.status !== "scheduled" || !ev.date) continue;
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const lead = 3 + Math.floor(rng() * 20);
    const kind = pick(["Chapter page", "Chapter message", "Newsletter"]);
    ev.mentions.push({
      id: nid("m"),
      sourceType: kind,
      quote: kind === "Newsletter" ? `Save the date: ${ev.title.split(": ")[1]}.` : `Join us for ${ev.title.split(": ")[1]}. Bring a friend!`,
      date: addDays(ev.date, -lead) > TODAY ? addDays(TODAY, -2) : addDays(ev.date, -lead),
      // Simulated mentions are not on the ICAA test site, so they carry no link.
      url: null,
    });
  }
  ev.mentions.sort((a, b) => b.date.localeCompare(a.date));
}
// The Wichita year-end gathering only appears on the page itself.
events.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));

// ---------- leaders ----------
const LEADERS = {
  buffalo: [["President", "Dana Whitfield", "2025-07-01", "2027-06-30"], ["Vice President", "Luis Ortega", "2025-07-01", "2027-06-30"], ["Secretary", "Priya Raman", "2026-07-01", "2028-06-30"], ["Treasurer", null, null, null]],
  "colorado-springs": [["Secretary (signs the welcome note)", "Cora Linden", null, null, "unlisted"]],
  duluth: [["President", "Erik Halvorsen", "2025-07-01", "2027-06-30"], ["Early Careers Coordinator", "Marisol Tran", "2026-11-01", "2028-06-30"], ["Education Co-chair", null, null, null], ["Outreach Coordinator", null, null, null]],
  "greater-rochester": [["President", "Jada Brooks", "2026-07-01", "2028-06-30"], ["Vice President", "Tom Kessler", "2026-07-01", "2028-06-30"], ["Treasurer", "Wen Li", "2025-07-01", "2027-06-30"]],
  madison: [["President", "Hannah Voss", "2021-07-01", "2023-06-30"], ["Vice President", "Carl Benning", "2022-07-01", "2024-06-30"], ["Treasurer", "Rita Okafor", "2021-07-01", "2023-06-30"]],
  newark: [["President", "Andre Celestin", "2025-07-01", "2027-06-30"], ["Secretary", "Mei Huang", "2025-07-01", "2027-06-30"], ["Treasurer", "Gabe Moreno", "2026-07-01", "2028-06-30"]],
  "north-dakota": [["President", "Lars Nygaard", "2021-07-01", "2023-06-30"], ["Secretary", "Beth Amundson", "2022-07-01", "2024-06-30"]],
  "northern-vermont": [["President", "Sophie Tremblay", "2021-07-01", "2023-06-30"], ["Treasurer", "Owen Pratt", "2022-07-01", "2024-06-30"]],
  "virginia-commonwealth": [["Chapter President", null, null, null, "unlisted"], ["Secretary (signs the welcome note)", "Rowan Vale", null, null, "unlisted"]],
  wichita: [["President", "Keisha Grant", "2025-07-01", "2027-06-30"], ["Vice President", "Paul Stroud", "2026-07-01", "2028-06-30"], ["Events Chair", "Nina Park", "2026-07-01", "2027-06-30"]],
};
function leaderStatus([role, name, start, end, forced]) {
  if (forced) return "unlisted";
  if (!name) return "vacant";
  if (end && end < TODAY) return "ended";
  return "current";
}

// ---------- staff notes ----------
const STAFF = ["Jordan", "Priya", "Sam", "Component relations manager"];
const NOTES = {
  buffalo: [["2026-10-14", "Jordan", "Dana says the board is recruiting a treasurer at the January social."]],
  "colorado-springs": [["2026-11-12", "Sam", "Left a voicemail for Cora. Will try email through the old contact list next."]],
  duluth: [["2026-11-20", "Priya", "Erik is happy to share a call for volunteers if we draft it."], ["2026-06-02", "Jordan", "Chapter takes a summer break most years and restarts in September."]],
  "greater-rochester": [["2026-09-10", "Jordan", "New board took over in July. Jada is the best first contact."]],
  madison: [["2026-08-19", "Sam", "Newsletters use fiscal-quarter labels. Ask if they can add calendar dates."]],
  newark: [["2026-10-02", "Priya", "Andre prefers phone over email for quick questions."]],
  "north-dakota": [["2026-11-17", "Priya", "Lovely growth in new members this fall. Worth a congratulations note."]],
  "northern-vermont": [["2026-11-24", "Jordan", "Sophie replied after the check-in. They are planning a winter program."]],
  "virginia-commonwealth": [["2026-11-21", "Sam", "Rowan confirmed they are updating the leadership page this month."]],
  wichita: [["2026-11-13", "Jordan", "Congratulated Keisha on the Chapter of Distinction award at the regional call."]],
};

// ---------- flag helpers ----------
const LABELS = {
  NO_RECENT_COMMS: "No recent messages",
  NO_UPCOMING_EVENT: "No upcoming events",
  EVENT_LOW_PROMOTION: "Event could use promotion",
  EVENT_CANCELLED_POSTPONED: "Event cancelled or postponed",
  LEADERSHIP: "Leadership listing",
  ONLINE_PRESENCE: "Contact details",
  ACHIEVEMENT: "Something to celebrate",
  ASSISTANCE_REQUEST: "Asked for help",
  MEMBERSHIP_RECOGNITION: "New members (proposed rule)",
  MEMBERSHIP_SUPPORT: "Membership check-in (proposed rule)",
  DATE_FORMAT: "Newsletter dates",
};
const SIGN = "\n\nWarmly,\nICAA chapter services";

function cleanQuote(q) {
  return String(q).replace(/\s+/g, " ").trim();
}
function convertEvidence(ev, chapterId, week, flagType) {
  if (ev.type === "quote") {
    const sourceType = flagType === "ACHIEVEMENT" || flagType === "ASSISTANCE_REQUEST" ? "Chapter message" : "Chapter page";
    return { sourceType, quote: cleanQuote(ev.quote), date: week, url: pageUrl(chapterId) };
  }
  if (ev.type === "membership") {
    return { sourceType: "Membership snapshot", quote: `${ev.total_membership} members, ${ev.new_members_30d} new in the last 30 days.`, date: ev.snapshot_date, url: null };
  }
  if (ev.type === "link_check") {
    return { sourceType: "Link check", quote: `The chapter's ${ev.kind === "linkedin" ? "LinkedIn" : ev.kind} link did not load.`, date: week, url: pageUrl(chapterId) };
  }
  return null;
}

function templateDraft(flag) {
  const name = chapterName[flag.chapterId];
  const hello = `Hello ${name} team,\n\n`;
  const ev = flag.eventTitle ? flag.eventTitle : "";
  const firstQuote = flag.evidence[0]?.quote || "";
  const noContact = latestOnlinePresence.has(`${flag.week}|${flag.chapterId}`)
    ? "The chapter page shows no contact email, so please confirm the address in our own records before sending."
    : null;
  switch (flag.type) {
    case "EVENT_LOW_PROMOTION":
      return { subject: `${name}: sharing ${ev.split(": ")[1] || "your next event"}`, staffNote: noContact, body: `${hello}We saw "${ev}" on your calendar and would love to help it reach more members. Would a short note in a national channel be useful?${SIGN}` };
    case "EVENT_CANCELLED_POSTPONED":
      return { subject: `${name}: checking in on ${(ev.split(": ")[1] || "your calendar").split(" — ")[0]}`, staffNote: noContact, body: `${hello}Thank you for keeping your calendar current. We noticed "${ev}" is still listed. If plans changed, would you like help updating the listing?${SIGN}` };
    case "NO_UPCOMING_EVENT":
      return { subject: `${name}: anything coming up we can share?`, staffNote: noContact, body: `${hello}We would love to help promote your next program. Do you have anything coming up that we could share with members?${SIGN}` };
    case "NO_RECENT_COMMS":
      return { subject: `${name}: saying hello`, staffNote: [ "The page shows no dated communication in the last 45 days. That means nothing is recorded, not that the chapter is inactive.", noContact ].filter(Boolean).join(" "), body: `${hello}We wanted to say hello and check in. Do you have news or an upcoming program we could help share with members?${SIGN}` };
    case "LEADERSHIP": {
      const s = flag.summary;
      if (/Open roles listed: (.*)\./.test(s)) {
        const roles = s.match(/Open roles listed: (.*)\./)[1];
        return { subject: `${name}: ${roles} role${roles.includes(",") ? "s" : ""}`, staffNote: noContact, body: `${hello}Your leadership listing shows an opening for ${roles}. Is there anything national can do to help you find a volunteer, such as a short call for volunteers we could share?${SIGN}` };
      }
      if (/terms ended/.test(s)) {
        return { subject: `${name}: leader terms shown have ended`, staffNote: "Every leader term on the page has ended. Please confirm current leaders in our own records before reaching out.", body: `${hello}We are updating our chapter records, and the leader terms on your page have ended. Could you let us know who your current chapter leaders are?${SIGN}` };
      }
      return { subject: `${name}: leaders to confirm`, staffNote: "The leadership section names no leaders. This is missing information, not a sign that anything is wrong. Please word any message as a friendly check-in.", body: `${hello}We are updating our chapter records. Could you let us know who your current chapter leaders are?${SIGN}` };
    }
    case "ONLINE_PRESENCE":
      if (/link does not load/.test(flag.summary)) {
        return { subject: `${name}: a chapter link does not load`, staffNote: "A link on the chapter page returns a not-found error. No replacement link was guessed.", body: `${hello}One of the links on your chapter page does not load for us. Could you send us the correct address?${SIGN}` };
      }
      return { subject: `${name}: best way to reach the chapter`, staffNote: "The page shows no contact email and no social links. Please look up a current contact in our own records.", body: `${hello}We want to be sure we can reach your chapter easily. What is the best email address for chapter news?${SIGN}` };
    case "ACHIEVEMENT":
      return { subject: `${name}: congratulations!`, staffNote: noContact, body: `${hello}We saw your recent message, "${firstQuote}" We are cheering from here! Would you be open to us sharing the news with other chapters?${SIGN}` };
    case "ASSISTANCE_REQUEST":
      return { subject: `${name}: your message asking for help`, staffNote: noContact, body: `${hello}We saw your message that says, "${firstQuote}" We would be glad to help you spread the word or find volunteers. What would be most useful right now?${SIGN}` };
    case "MEMBERSHIP_RECOGNITION": {
      const m = flag.evidence[0]?.quote.match(/(\d+) new/);
      const n = m ? m[1] : "several";
      return { subject: `${name}: recognition idea`, staffNote: "The recognition rule behind this flag is still proposed, not confirmed. Please find a contact in our own records before sending.", body: `${hello}Congratulations on welcoming ${n} new members in the last 30 days. Is there anything we can do to help your new members feel at home?${SIGN}` };
    }
    case "MEMBERSHIP_SUPPORT":
      return { subject: `${name}: saying hello`, staffNote: "The support rule behind this flag is still proposed. Treat it as a prompt for a friendly check-in, not a conclusion about the chapter.", body: `${hello}We wanted to check in and say hello. Would a short welcome note to new and prospective members, shared through national channels, be useful?${SIGN}` };
    case "DATE_FORMAT":
      return { subject: `${name}: newsletter dates`, staffNote: "Newsletter dates are fiscal-quarter labels (for example FY 2023 Q1), so no calendar date was assumed.", body: `${hello}We love seeing your newsletters on the chapter page. Could you add a calendar date to each one, so members can tell which is newest?${SIGN}` };
    default:
      return { subject: `${name}: checking in`, staffNote: null, body: `${hello}We wanted to check in and say hello.${SIGN}` };
  }
}

function splitReplayBody(body) {
  let text = body.replace(/^DRAFT FOR ICAA STAFF REVIEW - NOT SENT\s*/, "");
  const idx = text.indexOf("MESSAGE TO COPY");
  if (idx === -1) return { staffNote: null, body: text.trim() };
  let note = text.slice(0, idx).replace(/^Staff note, not for the chapter\.\s*/, "").trim();
  let msg = text.slice(idx).replace(/^MESSAGE TO COPY[^\n]*\n+/, "").trim();
  return { staffNote: note, body: msg };
}

// ---------- read replay ----------
const replayFiles = fs.readdirSync(path.join(OUT, "replay")).filter((f) => /^output_.*\.json$/.test(f)).sort();
const PROPOSED_TYPES = new Set(["MEMBERSHIP_RECOGNITION", "MEMBERSHIP_SUPPORT"]);
const flags = [];
const rawDrafts = [];
const exceptions = [];
const latestOnlinePresence = new Set();
for (const f of replayFiles) {
  const data = JSON.parse(fs.readFileSync(path.join(OUT, "replay", f), "utf8"));
  const week = data.as_of_date;
  for (const c of data.chapters) {
    c.flags.forEach((fl, i) => {
      // The membership rules are still proposed, so they are left out of the app (see Opportunities for Future Enhancements on About).
      // Ids keep the original position, so they match the replay files.
      if (PROPOSED_TYPES.has(fl.flag_type)) return;
      if (fl.flag_type === "ONLINE_PRESENCE" && /No contact email/.test(fl.summary)) latestOnlinePresence.add(`${week}|${c.chapter_id}`);
      flags.push({
        id: `${week}-${c.chapter_id}-${i + 1}`,
        week,
        chapterId: c.chapter_id,
        type: fl.flag_type,
        label: LABELS[fl.flag_type] || fl.flag_type,
        summary: fl.summary,
        eventTitle: fl.event_title || null,
        evidence: fl.evidence.map((e) => convertEvidence(e, c.chapter_id, week, fl.flag_type)).filter(Boolean),
      });
    });
  }
  for (const dr of data.drafts) if (!PROPOSED_TYPES.has(dr.flag_type)) rawDrafts.push({ week, ...dr });
  for (const ex of data.exceptions) exceptions.push({ week, chapterId: ex.chapter_id, note: ex.note });
}

// Two demo-only items added to this week's briefing (not from the replay runs).
// Madison: the newest newsletter is labeled FY 2023 Q1, so it is well past 45 days even without an exact date.
// Newark: a recent chapter message celebrates a big turnout. This one starts out snoozed.
flags.push(
  {
    id: `${TODAY}-madison-5`,
    week: TODAY,
    chapterId: "madison",
    type: "NO_RECENT_COMMS",
    label: LABELS.NO_RECENT_COMMS,
    summary: "The newest newsletter on the chapter page is labeled FY 2023 Q1, well over 45 days ago.",
    eventTitle: null,
    evidence: [{ sourceType: "Chapter page", quote: "FY 2023 Q1", date: TODAY, url: pageUrl("madison") }],
  },
  {
    id: `${TODAY}-newark-2`,
    week: TODAY,
    chapterId: "newark",
    type: "ACHIEVEMENT",
    label: LABELS.ACHIEVEMENT,
    summary: "A recent chapter message celebrates a big turnout at last week's event.",
    eventTitle: null,
    evidence: [{ sourceType: "Chapter message", quote: "Thanks to everyone who came out last week. What a turnout!", date: "2026-11-24", url: null }], // demo-only, not on the test site
  },
);

// First flagged: the earliest Monday in the unbroken run of weekly briefings that raised the same
// flag (same chapter and type, and same event for event flags) up to and including this week.
{
  const weeks = [...new Set(flags.map((f) => f.week))].sort();
  const key = (f) => `${f.chapterId}|${f.type}|${f.eventTitle ?? ""}`;
  const seen = new Map(weeks.map((w) => [w, new Set(flags.filter((f) => f.week === w).map(key))]));
  for (const f of flags) {
    let i = weeks.indexOf(f.week);
    while (i > 0 && seen.get(weeks[i - 1]).has(key(f))) i--;
    f.firstFlagged = weeks[i];
  }
}

// Match a real draft to a flag (same week, chapter and flag type; events also match on title).
function matchReal(flag, pool) {
  return pool.find((dr) => {
    if (dr.chapter_id !== flag.chapterId || dr.flag_type !== flag.type) return false;
    if (flag.eventTitle) {
      const short = flag.eventTitle.split(": ")[1].split(" — ")[0];
      return dr.subject.includes(short) || dr.body.includes(short);
    }
    return true;
  });
}

const drafts = flags.map((flag) => {
  let real = matchReal(flag, rawDrafts.filter((dr) => dr.week === flag.week));
  let reused = false;
  if (!real && flag.week === TODAY) {
    // Reuse the most recent real draft for the same chapter and flag type, when the wording still fits.
    const earlier = rawDrafts.filter((dr) => dr.week < flag.week).reverse();
    const candidate = matchReal(flag, earlier);
    if (candidate && candidate.flag_type !== "NO_RECENT_COMMS") {
      real = candidate;
      reused = true;
    }
  }
  if (real) {
    const { staffNote, body } = splitReplayBody(real.body);
    const isStaffOnly = /staff@example/.test(real.recipient);
    return {
      id: flag.id,
      flagId: flag.id,
      chapterId: flag.chapterId,
      week: flag.week,
      type: flag.type,
      to: email(flag.chapterId),
      from: "chapters@icaa.org",
      subject: real.subject,
      staffNote,
      body: isStaffOnly && !/^Hello/.test(body) ? `Hello ${chapterName[flag.chapterId]} team,\n\n${body}` : body,
      source: reused ? "replay (earlier week)" : "replay",
    };
  }
  const t = templateDraft(flag);
  return { id: flag.id, flagId: flag.id, chapterId: flag.chapterId, week: flag.week, type: flag.type, to: email(flag.chapterId), from: "chapters@icaa.org", subject: t.subject, staffNote: t.staffNote, body: t.body, source: "template" };
});

// ---------- briefings and outcomes ----------
const mondays = [];
for (let s = "2026-01-05"; s <= TODAY; s = addDays(s, 7)) mondays.push(s);
const replayWeeks = new Set(flags.map((f) => f.week));

function activityDates(chapterId) {
  return [
    ...comms.filter((c) => c.chapterId === chapterId).map((c) => c.date),
    ...events.filter((e) => e.chapterId === chapterId && e.date && e.status === "scheduled").map((e) => e.date),
  ].sort();
}
const ACT = Object.fromEntries(CHAPTERS.map((c) => [c.id, activityDates(c.id)]));
const lastActivityBefore = (cid, date) => [...ACT[cid]].reverse().find((x) => x < date) || null;

const SIM_TYPES = ["EVENT_LOW_PROMOTION", "LEADERSHIP", "ONLINE_PRESENCE", "ASSISTANCE_REQUEST", "ACHIEVEMENT", "EVENT_CANCELLED_POSTPONED"];
const SIM_SUMMARY = {
  NO_RECENT_COMMS: "No dated communication within the last 45 days is recorded on the chapter page.",
  NO_UPCOMING_EVENT: "No upcoming event is listed on the chapter page.",
  EVENT_LOW_PROMOTION: "An upcoming event shows little or no related communication.",
  EVENT_CANCELLED_POSTPONED: "An event is labelled cancelled or postponed on the chapter page.",
  LEADERSHIP: "The leadership listing needs a look.",
  ONLINE_PRESENCE: "The chapter page does not show a working way to reach the chapter online.",
  ACHIEVEMENT: "A recent chapter message mentions an award or milestone.",
  ASSISTANCE_REQUEST: "A recent chapter message asks readers for help.",
};

function pickOutcome(isRecentWeek) {
  const r = rng();
  if (r < 0.46) return "sent";
  if (r < 0.62) return "contact_logged";
  if (r < 0.82) return "dismissed";
  if (r < 0.92) return "snoozed";
  return isRecentWeek ? "open" : "dismissed";
}

const briefings = [];
for (const week of mondays) {
  if (week === TODAY) {
    briefings.push({ date: week, source: "replay", live: true, items: flags.filter((f) => f.week === week).map((f) => ({ id: f.id, chapterId: f.chapterId, type: f.type, summary: f.summary })) });
    continue;
  }
  const isReplay = replayWeeks.has(week);
  const weekIdx = mondays.indexOf(week);
  const recent = mondays.length - 1 - weekIdx <= 4;
  let items;
  if (isReplay) {
    items = flags.filter((f) => f.week === week).map((f) => ({ id: f.id, chapterId: f.chapterId, type: f.type, summary: f.summary }));
  } else {
    const n = Math.max(2, Math.round((6 + rng() * 4) * MULT[monthOf(week)] ** 1.3));
    items = [];
    for (let i = 0; i < n; i++) {
      // Staff attention leans toward chapters that have gone quiet.
      const quietOnes = CHAPTERS.filter((c) => { const l = lastActivityBefore(c.id, week); return !l || diffDays(week, l) > 30; });
      const ch = quietOnes.length && chance(0.45) ? pick(quietOnes) : pick(CHAPTERS);
      const last = lastActivityBefore(ch.id, week);
      const quiet = !last || diffDays(week, last) > 45;
      const type = quiet ? (chance(0.7) ? "NO_RECENT_COMMS" : "NO_UPCOMING_EVENT") : pick(SIM_TYPES);
      if (items.some((x) => x.chapterId === ch.id && x.type === type)) continue;
      items.push({ id: `${week}-sim-${i + 1}`, chapterId: ch.id, type, summary: SIM_SUMMARY[type] });
    }
  }
  const prevWeek = addDays(week, -7);
  for (const it of items) {
    it.outcome = pickOutcome(recent);
    if (it.type === "NO_RECENT_COMMS" && !isReplay) {
      // Over the summer many chapters are on break, so staff mostly let quiet-chapter flags wait until August.
      const summer = [5, 6, 7].includes(monthOf(week));
      it.outcome = summer ? (chance(0.25) ? "sent" : chance(0.5) ? "snoozed" : "dismissed") : chance(0.75) ? "sent" : "contact_logged";
    }
    // A flag that repeats from last week usually got handled already, so it is rarely re-sent.
    if (isReplay && flags.some((f) => f.week === prevWeek && f.chapterId === it.chapterId && f.type === it.type)) {
      const r = rng();
      it.outcome = r < 0.45 ? "dismissed" : r < 0.8 ? "snoozed" : r < 0.9 ? "contact_logged" : "open";
    }
    // Story beats that match the replay: quiet chapters got a check-in on Nov 9 and Nov 16.
    if (week === "2026-11-09" && it.type === "NO_RECENT_COMMS" && ["virginia-commonwealth", "northern-vermont"].includes(it.chapterId)) it.outcome = "sent";
    if (week === "2026-11-16" && it.type === "NO_RECENT_COMMS" && it.chapterId === "duluth") it.outcome = "sent";
    if (["DATE_FORMAT"].includes(it.type)) it.outcome = "dismissed";
    it.outcomeDate = addDays(week, it.outcome === "snoozed" ? 7 : Math.floor(rng() * 3));
    it.inaccurate = it.outcome === "dismissed" && chance(isReplay ? 0.1 : items.length >= 8 ? 0.12 : 0);
  }
  // The simulated year stays above the 90% pause line, as the real replay weeks did.
  while (items.length && items.filter((i) => i.inaccurate).length / items.length > 0.1) items.find((i) => i.inaccurate).inaccurate = false;
  briefings.push({ date: week, source: isReplay ? "replay" : "simulated", live: false, items });
}

// ---------- close out items still open in past weeks ----------
// Before the Dec 7 week, nothing stays open: 90% are completed (check-in sent or contact logged)
// and the other 10% are snoozed or dismissed, with more snoozed than dismissed.
{
  const stillOpen = briefings.filter((b) => !b.live).flatMap((b) => b.items.map((it) => ({ b, it }))).filter(({ it }) => it.outcome === "open");
  const n = stillOpen.length;
  const rest = n ? Math.max(1, Math.round(n * 0.1)) : 0;
  const dismissedN = Math.floor((rest - 1) / 2); // always fewer dismissed than snoozed
  const snoozedN = rest - dismissedN;
  const complete = n - rest;
  // The most recent ones are the likeliest to be waiting, so they take the snoozed and dismissed slots.
  stillOpen.sort((x, y) => x.b.date.localeCompare(y.b.date) || x.it.id.localeCompare(y.it.id));
  stillOpen.forEach(({ b, it }, i) => {
    if (i < complete) it.outcome = i % 3 === 2 ? "contact_logged" : "sent";
    else if (i < complete + snoozedN) it.outcome = "snoozed";
    else it.outcome = "dismissed";
    it.outcomeDate = addDays(b.date, it.outcome === "snoozed" ? 7 : 1 + (i % 3));
    it.inaccurate = false;
  });
  console.log({ closedOut: n, complete, snoozed: snoozedN, dismissed: dismissedN });
}

// ---------- a few misses in the simulated weeks ----------
// Before Nov 2 most weeks had a suggestion or two that staff reported as inaccurate, so weekly accuracy
// sits between 92% and 100% instead of a flat 100%. A week with a miss gets enough extra suggestions
// (dismissed or snoozed) that one miss in it stays at or above 92%. Uses its own random stream so
// nothing else in the data shifts.
{
  const r2 = mulberry32(926);
  const pick2 = (arr) => arr[Math.floor(r2() * arr.length)];
  for (const b of briefings) {
    if (b.live || b.source !== "simulated" || b.date >= "2026-11-02") continue;
    if (r2() < 0.35) continue; // about a third of weeks stay at 100%
    const misses = r2() < 0.2 ? 2 : 1;
    const target = misses === 2 ? 25 + Math.floor(r2() * 6) : 13 + Math.floor(r2() * 8); // keeps every week at 92% to 95%
    let k = 0;
    while (b.items.length < target && k < 200) {
      k++;
      const ch = pick2(CHAPTERS);
      const type = pick2(SIM_TYPES);
      if (b.items.some((x) => x.chapterId === ch.id && x.type === type)) continue;
      const outcome = r2() < 0.7 ? "dismissed" : "snoozed";
      b.items.push({ id: `${b.date}-sim-x${b.items.length + 1}`, chapterId: ch.id, type, summary: SIM_SUMMARY[type], outcome, outcomeDate: addDays(b.date, outcome === "snoozed" ? 7 : 1 + Math.floor(r2() * 3)), inaccurate: false });
    }
    const dismissed = b.items.filter((x) => x.outcome === "dismissed");
    for (let m = 0; m < misses && m < dismissed.length; m++) dismissed[dismissed.length - 1 - m].inaccurate = true;
  }
}

// ---------- this week's carried-over items ----------
// Items in the Dec 7 briefing that were first flagged in an earlier week start out mostly handled:
// 90% completed (check-in sent), 10% snoozed or dismissed, with more snoozed than dismissed.
// A cancelled event still on the calendar and an open role being filled next month wait (snoozed);
// the newsletter-date note is dismissed.
{
  const live = briefings.find((b) => b.live);
  const flagOf = Object.fromEntries(flags.map((f) => [f.id, f]));
  const carried = live.items.filter((it) => flagOf[it.id].firstFlagged < TODAY);
  const rest = Math.max(1, Math.round(carried.length * 0.1));
  const dismissedN = Math.floor((rest - 1) / 2);
  const snoozedN = rest - dismissedN;
  const rank = (t) => (t === "EVENT_CANCELLED_POSTPONED" ? 0 : t === "DATE_FORMAT" ? 1 : t === "LEADERSHIP" ? 2 : 3);
  const order = [...carried].sort((x, y) => rank(x.type) - rank(y.type) || x.id.localeCompare(y.id));
  const dismissPick = order.filter((it) => it.type === "DATE_FORMAT").slice(0, dismissedN);
  const snoozePick = order.filter((it) => !dismissPick.includes(it)).slice(0, snoozedN);
  for (const it of carried) {
    if (dismissPick.includes(it)) it.initial = { status: "dismissed", date: TODAY };
    else if (snoozePick.includes(it)) it.initial = { status: "snoozed", snoozeUntil: addDays(TODAY, 7), date: TODAY };
    else it.initial = { status: "sent", date: TODAY };
  }
  // Staff worked through carried-over items over the weekdays before the briefing (Tue Dec 1 to Mon Dec 7).
  // Each chapter hears from us at most once a day, and never on the same day as another contact.
  const nov30 = briefings.find((b) => b.date === "2026-11-30");
  const keyOf = (it) => `${it.chapterId}|${it.type}|${flagOf[it.id].eventTitle ?? ""}`;
  const prevOf = Object.fromEntries(nov30.items.map((p) => [keyOf(p), p]));
  // If the Nov 30 version was already sent or logged, staff had set it aside that week instead, so no one is contacted twice about the same thing.
  for (const it of carried) {
    const p = prevOf[keyOf(it)];
    if (p && it.initial.status === "sent" && (p.outcome === "sent" || p.outcome === "contact_logged")) {
      p.outcome = "dismissed";
      p.outcomeDate = nov30.date;
    }
  }
  const DAYS = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", TODAY];
  const busy = new Set(
    briefings.flatMap((b) => b.items.filter((x) => x.outcomeDate && ["sent", "contact_logged"].includes(x.outcome)).map((x) => `${x.chapterId}|${x.outcomeDate}`)),
  );
  ["buffalo|2026-12-03", "virginia-commonwealth|2026-12-02", "madison|2026-12-04"].forEach((k) => busy.add(k));
  const load = Object.fromEntries(DAYS.map((d) => [d, 0]));
  for (const it of [...carried].sort((x, y) => x.id.localeCompare(y.id))) {
    const after = prevOf[keyOf(it)]?.outcome === "snoozed" ? "0000" : prevOf[keyOf(it)]?.outcomeDate ?? "0000";
    const ok = DAYS.filter((d) => d > after && !busy.has(`${it.chapterId}|${d}`));
    // Most of the work happened Tue to Fri; Monday morning only has a couple left.
    const share = (d) => load[d] / (d === TODAY ? 2 : 6);
    const day = (ok.length ? ok : [TODAY]).reduce((a, b) => (share(b) < share(a) ? b : a));
    it.initial.date = day;
    load[day]++;
    busy.add(`${it.chapterId}|${day}`);
  }
  console.log({ handledByDay: load });
  const newark = live.items.find((it) => it.id === `${TODAY}-newark-2`);
  newark.initial = { status: "snoozed", snoozeUntil: addDays(TODAY, 7), date: TODAY };
  console.log({ carriedOver: carried.length, sent: carried.length - rest, snoozed: snoozedN, dismissed: dismissedN });
}

// ---------- contact log ----------
const contacts = [];
for (const b of briefings) {
  for (const it of b.items || []) {
    if (it.outcome === "sent") {
      contacts.push({ id: nid("k"), date: it.outcomeDate, chapterId: it.chapterId, channel: "Aurelle email", staff: pick(STAFF), note: `Check-in sent: ${(LABELS[it.type] || it.type).toLowerCase()}.`, itemId: it.id });
    } else if (it.outcome === "contact_logged") {
      const channel = pick(["Phone", "Email sent outside Aurelle", "In person or video"]);
      contacts.push({ id: nid("k"), date: it.outcomeDate, chapterId: it.chapterId, channel, staff: pick(STAFF), note: pick(["Quick call, all good.", "Talked through upcoming plans.", "Shared a promotion idea.", "Left a friendly voicemail.", "Caught up at the regional meeting."]), itemId: it.id });
    }
  }
}
for (const it of briefings.find((b) => b.live).items) {
  if (it.initial?.status === "sent") {
    contacts.push({ id: nid("k"), date: it.initial.date, chapterId: it.chapterId, channel: "Aurelle email", staff: pick(STAFF), note: `Check-in sent: ${(LABELS[it.type] || it.type).toLowerCase()}.`, itemId: it.id });
  }
}
// Recent contacts staff logged themselves, outside Aurelle, for a third of the chapters.
for (const [chapterId, date, channel, staff, note] of [
  ["buffalo", "2026-12-03", "Phone", "Jordan", "Called Dana about the treasurer search. They hope to fill it at the January social."],
  ["virginia-commonwealth", "2026-12-02", "In person or video", "Sam", "Video call with Rowan about updating the leadership page."],
  ["madison", "2026-12-04", "Email sent outside Aurelle", "Priya", "Emailed the chapter from my own inbox to ask for current leader names."],
]) contacts.push({ id: nid("k"), date, chapterId, channel, staff, note });
contacts.sort((a, b) => b.date.localeCompare(a.date));

// ---------- impact ----------
// This week's sends are counted live in the app (it reads them from the demo state), so they are left out here.
const liveIds = new Set(briefings.find((b) => b.live).items.map((i) => i.id));
const checkins = contacts.filter((c) => c.channel === "Aurelle email" && !liveIds.has(c.itemId));
// Chapters often answer a check-in with something new on the calendar. Earlier in the year, about half
// of sent check-ins are followed by a small chapter event within 30 days. These stay out of the replay
// window (quiet chapters before Sep 8, the rest before Nov 1), so the real Nov 9 to Dec 7 flags still hold.
{
  const QUIET = new Set(["colorado-springs", "north-dakota", "madison"]);
  const RESP = ["Coffee and catch-up", "Volunteer planning huddle", "Member welcome social", "Board check-in call", "Scoop social"];
  for (const ci of [...checkins].sort((a, b) => a.date.localeCompare(b.date))) {
    const ch = CHAPTERS.find((c) => c.id === ci.chapterId);
    if (!chance(RESPONSE_RATE)) continue;
    let date = addDays(ci.date, 4 + Math.floor(rng() * 20));
    if (onBreak(ch.style, date)) date = addDays(SUMMER_BREAK[1], 1 + Math.floor(rng() * 10));
    const limit = QUIET.has(ch.id) ? "2026-09-07" : "2026-10-31";
    if (date > limit || diffDays(date, ci.date) > 30 || ACT[ch.id].includes(date)) continue;
    events.push({ id: nid("e"), chapterId: ch.id, title: `${ch.name}: ${pick(RESP)}`, date, status: "scheduled", lowPromotion: false, mentions: [] });
    ACT[ch.id].push(date);
    ACT[ch.id].sort();
  }
  events.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
}
// Re-engaged: new chapter activity within 30 days after a check-in. One new activity counts once, even if several check-ins came before it.
const reengaged = [];
for (const ci of [...checkins].sort((a, b) => a.date.localeCompare(b.date))) {
  const next = ACT[ci.chapterId].find((x) => x > ci.date && diffDays(x, ci.date) <= 30 && x <= TODAY);
  if (!next) continue;
  if (reengaged.some((r) => r.chapterId === ci.chapterId && r.activityDate === next)) continue;
  reengaged.push({ chapterId: ci.chapterId, checkinDate: ci.date, activityDate: next });
}
// Check-ins include messages sent in Aurelle and contacts staff logged themselves (calls, own email, meetings).
const staffLogged = contacts.filter((c) => c.channel !== "Aurelle email" && c.date <= TODAY);
const allCheckins = [...checkins, ...staffLogged];
// A check-in "worked" when the chapter had new activity within 30 days after it.
const worked = (ci) => ACT[ci.chapterId].some((x) => x > ci.date && diffDays(x, ci.date) <= 30 && x <= TODAY);
const uniq = (xs) => [...new Set(xs)].sort();
const monthly = Array.from({ length: 12 }, (_, i) => {
  const inMonth = allCheckins.filter((c) => monthOf(c.date) === i + 1 && c.date <= TODAY);
  return {
    month: i + 1,
    checkins: inMonth.filter((c) => c.channel === "Aurelle email").length,
    staffLogged: inMonth.filter((c) => c.channel !== "Aurelle email").length,
    // Distinct chapters, so these never go above 10. Re-engaged chapters are counted in the month of the check-in.
    chaptersCheckedIn: uniq(inMonth.map((c) => c.chapterId)),
    chaptersReengaged: uniq(inMonth.filter(worked).map((c) => c.chapterId)),
  };
});
const checkinsWorked = allCheckins.filter(worked).length;
const perChapter = Object.fromEntries(
  CHAPTERS.map((ch) => [ch.id, { aurelle: checkins.filter((c) => c.chapterId === ch.id).length, staff: staffLogged.filter((c) => c.chapterId === ch.id).length }]),
);

// ---------- chapters out ----------
const chaptersOut = CHAPTERS.map((c) => ({
  id: c.id,
  name: c.name,
  email: email(c.id),
  pageUrl: pageUrl(c.id),
  leaders: LEADERS[c.id].map((l) => ({ role: l[0], name: l[1], termStart: l[2], termEnd: l[3], status: leaderStatus(l) })),
  notes: (NOTES[c.id] || []).map(([date, author, text], i) => ({ id: `n-${c.id}-${i + 1}`, date, author, text })),
}));

const write = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + "\n");
// ---------- title case for event names and flag labels ----------
// Event names and labels are shown in title case. Quotes from chapter pages stay exactly as written.
const SMALL = new Set(["a", "an", "the", "and", "but", "or", "nor", "for", "as", "at", "by", "in", "of", "on", "to", "vs", "via", "per", "with"]);
function titleCase(str) {
  const words = str.split(" ");
  return words
    .map((w, i) => {
      const afterColon = i > 0 && words[i - 1].endsWith(":");
      const edge = i === 0 || i === words.length - 1 || afterColon;
      return w
        .split("-")
        .map((part, j, parts) => {
          const m = part.match(/^([("“]*)(.*)$/);
          const [, lead, core] = m;
          const lower = core.toLowerCase();
          if (SMALL.has(lower.replace(/[^a-z]/g, "")) && !(edge && j === 0) && !(j === parts.length - 1 && parts.length > 1) && !(i === words.length - 1)) return lead + core;
          return lead + core.charAt(0).toUpperCase() + core.slice(1);
        })
        .join("-");
    })
    .join(" ");
}
{
  const rename = new Map();
  for (const ev of events) {
    const t = titleCase(ev.title);
    rename.set(ev.title, t);
    const [, short] = ev.title.split(": ");
    if (short) rename.set(short.split(" — ")[0], t.split(": ")[1].split(" — ")[0]);
    ev.title = t;
  }
  for (const f of flags) if (f.eventTitle && !rename.has(f.eventTitle)) rename.set(f.eventTitle, titleCase(f.eventTitle));
  // Longest names first, so a full title is replaced before its shorter part.
  const pairs = [...rename].filter(([a, b]) => a !== b).sort((x, y) => y[0].length - x[0].length);
  const fix = (text) => (text ? pairs.reduce((t, [a, b]) => t.split(a).join(b), text) : text);
  for (const f of flags) {
    if (f.eventTitle) f.eventTitle = rename.get(f.eventTitle) ?? titleCase(f.eventTitle);
    f.summary = fix(f.summary);
    f.label = titleCase(f.label);
  }
  for (const d of drafts) {
    d.subject = fix(d.subject);
    d.body = fix(d.body);
    d.staffNote = fix(d.staffNote);
  }
  for (const b of briefings) for (const it of b.items) it.summary = fix(it.summary);
  for (const k of Object.keys(LABELS)) LABELS[k] = titleCase(LABELS[k]);
}

write("chapters.json", chaptersOut);
write("flags.json", flags);
write("drafts.json", drafts);
write("exceptions.json", exceptions);
write("events.json", events);
write("comms.json", comms);
write("briefings.json", briefings);
write("contacts.json", contacts);
write("impact.json", { monthly, reengaged, checkinsWorked, perChapter, labels: Object.fromEntries(Object.entries(LABELS).filter(([k]) => !PROPOSED_TYPES.has(k))) });

console.log({ flags: flags.length, drafts: drafts.length, real: drafts.filter((x) => x.source !== "template").length, events: events.length, comms: comms.length, briefings: briefings.length, contacts: contacts.length, checkins: checkins.length, reengaged: reengaged.length });
console.log(monthly.map((m) => `${m.month}:${m.checkins}+${m.staffLogged}/${m.chaptersCheckedIn.length}/${m.chaptersReengaged.length}`).join(" "), { checkinsWorked, all: allCheckins.length });
