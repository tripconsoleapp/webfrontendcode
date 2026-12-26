import { RequestStatusView } from "@/components/plan/request-status-view";

export default async function RequestStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestStatusView requestId={id} />;
}
