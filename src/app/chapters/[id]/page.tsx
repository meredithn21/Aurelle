import { chapters } from "@/lib/data";
import ChapterClient from "./ChapterClient";

export function generateStaticParams() {
  return chapters.map((c) => ({ id: c.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChapterClient id={id} />;
}
