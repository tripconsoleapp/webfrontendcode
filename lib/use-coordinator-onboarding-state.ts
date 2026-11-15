"use client";

import { useEffect, useState } from "react";
import { CoordinatorOnboardingState, getCoordinatorOnboarding } from "./coordinator-onboarding";

/** Mirrors lib/use-operator-onboarding-state.ts — the one place a
 *  Coordinator page reads the onboarding record, so every page stays in
 *  sync with lib/coordinator-onboarding.ts without re-implementing the
 *  same effect. */
export function useCoordinatorOnboardingState() {
  const [state, setState] = useState<CoordinatorOnboardingState | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setState(getCoordinatorOnboarding());
    setLoaded(true);
  }, []);

  return { state, loaded };
}
