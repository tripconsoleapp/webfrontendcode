import Link from "next/link";
import { Clock3, PartyPopper } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export function ListingSuccess({ listingName }: { listingName: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/40 text-navy">
        <PartyPopper size={26} />
      </span>
      <div>
        <h2 className="font-heading text-xl font-semibold text-navy">&ldquo;{listingName}&rdquo; submitted</h2>
        <p className="mt-2 max-w-sm font-body text-sm text-text-grey">
          Your listing has been saved and added to My Listings.
        </p>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-orange/30 bg-orange/5 px-4 py-3 text-left">
        <Clock3 size={18} className="shrink-0 text-orange" />
        <p className="font-body text-sm text-navy/80">
          <span className="font-semibold">Status: Pending Review.</span> It stays hidden from organizers until an admin
          approves it — there's no automatic publishing in this demo.
        </p>
      </div>

      <Link href="/operator/listings" className={buttonVariants({ variant: "accent" })}>
        View Listing
      </Link>
    </div>
  );
}
