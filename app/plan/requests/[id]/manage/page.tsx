import { RequestManageView } from "@/components/plan/request-manage-view";

export default async function RequestManagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestManageView requestId={id} />;
}
