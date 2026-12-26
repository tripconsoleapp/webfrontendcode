import { RequestPayView } from "@/components/plan/request-pay-view";

export default async function RequestPayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestPayView requestId={id} />;
}
