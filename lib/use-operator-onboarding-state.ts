"use client";

import { useEffect, useState } from "react";
import { OperatorOnboardingState, getOperatorOnboarding } from "./operator-onboarding";

/** Every Operator page needs the same onboarding record (for the topbar's
 *  business identity, and Overview's own content) — this is the one place
 *  that reads it, so every page stays in sync with lib/operator-onboarding.ts
 *  without each re-implementing the same effect. */
export function useOperatorOnboardingState() {
  const [state, setState] = useState<OperatorOnboardingState | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setState(getOperatorOnboarding());
    setLoaded(true);
  }, []);

  return { state, loaded };
}
