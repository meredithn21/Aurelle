import { latestFlags } from "@/lib/data";
import ReviewClient from "./ReviewClient";

export function generateStaticParams() {
  return latestFlags.map((f) => ({ id: f.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewClient id={id} />;
}
