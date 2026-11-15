import { AuthSplitLayout } from "@/components/auth/auth-split-layout";
import { CoordinatorOnboardingFlow } from "@/components/onboarding/coordinator/coordinator-onboarding-flow";

export default function CoordinatorOnboardingPage() {
  return (
    <AuthSplitLayout
      imageUrl="https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1400&q=80"
      imageAlt="A guide checking a route map on a Kerala hillside trail"
      location="Field Coordinator Onboarding"
      quote="The people on the ground make every trip actually work."
      quoteEmphasis="Let's get you set up."
    >
      <CoordinatorOnboardingFlow />
    </AuthSplitLayout>
  );
}
