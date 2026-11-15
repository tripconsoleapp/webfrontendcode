import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { WalletContent } from "@/components/wallet/wallet-content";

export default function WalletPage() {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <WalletContent />
      </Suspense>
    </AppShell>
  );
}
