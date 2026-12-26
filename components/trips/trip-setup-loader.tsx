"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface TripSetupLoaderProps {
  templateName?: string;
  nextHref: string;
}

export function TripSetupLoader({ nextHref }: TripSetupLoaderProps) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      router.push(nextHref);
    } catch {
      const timeout = setTimeout(() => setFailed(true), 0);
      return () => clearTimeout(timeout);
    }
  }, [router, nextHref]);

  if (failed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-6 py-16 text-center">
        <h1 className="font-heading text-xl font-semibold text-navy">
          Something went wrong
        </h1>
        <p className="font-body text-sm text-text-grey">
          We couldn&apos;t open your planning workspace.
        </p>
        <a
          href={nextHref}
          className="font-body text-sm font-semibold text-orange underline underline-offset-4"
        >
          Try again
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-white px-6 py-16 text-center">
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-2 border-navy/15 border-t-navy motion-reduce:animate-none"
      />
      <div className="flex max-w-xs flex-col items-center gap-2">
        <h1 className="font-heading text-2xl font-semibold text-navy">
          Getting your trip ready
        </h1>
        <p className="font-body text-sm text-text-grey">
          Just a moment. We&apos;re preparing your planning workspace.
        </p>
      </div>
    </div>
  );
}
