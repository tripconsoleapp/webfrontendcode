import type { Metadata } from "next";
import { PublicLandingView } from "@/components/public/public-landing-view";

export const metadata: Metadata = {
  title: "Trip.Console — Plan a group trip across Kerala",
  description:
    "Plan school, college, corporate, pilgrimage and family group trips across Kerala. Pick a place or theme, see an itemised estimate, and send a request — Trip.Console confirms pricing with real partners.",
};

export default function WelcomePage() {
  return <PublicLandingView />;
}
