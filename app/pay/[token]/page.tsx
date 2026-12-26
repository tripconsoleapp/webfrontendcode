import { SplitPayPage } from "@/components/payments/split-pay-page";

export default async function SplitPayRoute({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await params;
  const { m } = await searchParams;

  return <SplitPayPage token={token} memberId={typeof m === "string" ? m : null} />;
}
