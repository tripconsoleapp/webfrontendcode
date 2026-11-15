import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { OperatorOnboardingFlow } from "@/components/onboarding/operator/operator-onboarding-flow";

export default function OperatorOnboardingPage() {
  return (
    <AuthSplitLayout
      imageUrl="https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1400&q=80"
      imageAlt="A tour bus on a Kerala highway"
      location="Operator Onboarding"
      quote="The businesses behind every trip matter as much as the trip itself."
      quoteEmphasis="Let's get yours set up."
    >
      <OperatorOnboardingFlow />
    </AuthSplitLayout>
  );
}
