"use client";

import Link from "next/link";
import { ClipboardCheck, ListChecks, PlusCircle, User, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { OperatorPlaceholder } from "@/components/operator/operator-placeholder";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";

// A Lucide icon *component* can't be passed as a prop from the server
// component pages (app/operator/**/page.tsx, deliberately left as plain
// server components) into this "use client" component — React can't
// serialize a function/component reference across that boundary (this
// broke `next build` with "Functions cannot be passed directly to Client
// Components"). A plain string key is serializable; the lookup happens
// entirely on this side instead.
const ICONS = {
  listings: ListChecks,
  add: PlusCircle,
  bookings: ClipboardCheck,
  profile: User,
} as const;

interface PlaceholderPageContentProps {
  pageTitle: string;
  icon: keyof typeof ICONS;
  heading: string;
  description: string;
}

/** Shared by every Operator route not yet built in this phase (My
 *  Listings, Add Listing, Assigned Bookings, Profile) — same
 *  state-loading and "no account yet" handling as the Overview page, so
 *  direct navigation to any of these behaves consistently. */
export function PlaceholderPageContent({ pageTitle, icon, heading, description }: PlaceholderPageContentProps) {
  const { state, loaded } = useOperatorOnboardingState();

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Operator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Operator onboarding first to set up your business and see your dashboard.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  return (
    <OperatorShell title={pageTitle} businessName={state.business.businessName}>
      <OperatorPlaceholder icon={ICONS[icon]} title={heading} description={description} />
    </OperatorShell>
  );
}
