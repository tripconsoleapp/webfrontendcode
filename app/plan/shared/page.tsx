import { SharedView } from "@/components/plan/shared-view";

export default async function PlanSharedPage({
  searchParams,
}: {
  searchParams: Promise<{ d?: string }>;
}) {
  const { d } = await searchParams;
  return <SharedView encoded={d} />;
}
