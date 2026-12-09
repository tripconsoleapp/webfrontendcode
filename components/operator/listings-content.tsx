"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ListChecks, PlusCircle, Search, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import { BUSINESS_TYPE_OPTIONS, BusinessType, getFormalVerificationLevel } from "@/lib/operator-onboarding";
import {
  OperatorListing,
  ListingStatus,
  LISTING_STATUS_LABEL,
  getOperatorListings,
  getListingCounts,
  updateListing,
  deleteListing,
} from "@/lib/operator-listings-mock";
import { ListingsList } from "@/components/operator/listings-list";
import { ListingDetailDialog } from "@/components/operator/listing-detail-dialog";
import { ListingEditDialog, ListingEditValues } from "@/components/operator/listing-edit-dialog";
import { FilterPillGroup } from "@/components/operator/filter-pill-group";

const CATEGORY_TABS: { id: "all" | BusinessType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "vehicle_provider", label: "Vehicles" },
  { id: "hotel", label: "Hotels" },
  { id: "restaurant", label: "Restaurants" },
];

const STATUS_OPTIONS: { id: "all" | ListingStatus; label: string }[] = [
  { id: "all", label: "All Statuses" },
  { id: "draft", label: LISTING_STATUS_LABEL.draft },
  { id: "pending_review", label: LISTING_STATUS_LABEL.pending_review },
  { id: "approved", label: LISTING_STATUS_LABEL.approved },
  { id: "rejected", label: LISTING_STATUS_LABEL.rejected },
];

export function ListingsContent() {
  const { state, loaded } = useOperatorOnboardingState();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";

  const [listings, setListings] = useState<OperatorListing[] | null>(null);
  const [category, setCategory] = useState<"all" | BusinessType>("all");
  const [status, setStatus] = useState<"all" | ListingStatus>("all");
  const [search, setSearch] = useState("");

  const [viewingListing, setViewingListing] = useState<OperatorListing | null>(null);
  const [editingListing, setEditingListing] = useState<OperatorListing | null>(null);
  const [deletingListing, setDeletingListing] = useState<OperatorListing | null>(null);

  useEffect(() => {
    if (loaded && state) setListings(getOperatorListings(demo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, state, demo]);

  const filtered = useMemo(() => {
    if (!listings) return [];
    const needle = search.trim().toLowerCase();
    return listings
      .filter((l) => category === "all" || l.category === category)
      .filter((l) => status === "all" || l.status === status)
      .filter((l) => !needle || l.name.toLowerCase().includes(needle))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [listings, category, status, search]);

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
          Complete Operator onboarding first to set up your business and see your listings.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  if (listings === null) {
    return (
      <OperatorShell title="My Listings" businessName={state.business.businessName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </OperatorShell>
    );
  }

  const formalLevel = getFormalVerificationLevel(state);
  const hasAnyListings = listings.length > 0;
  const hasFiltersApplied = category !== "all" || status !== "all" || search.trim().length > 0;

  const categoryCounts = {
    all: listings.length,
    vehicle_provider: listings.filter((l) => l.category === "vehicle_provider").length,
    hotel: listings.filter((l) => l.category === "hotel").length,
    restaurant: listings.filter((l) => l.category === "restaurant").length,
  };
  const categoryFiltered = listings.filter((l) => category === "all" || l.category === category);
  const statusCountTotals = getListingCounts(categoryFiltered);
  const statusCounts: Record<ListingStatus, number> = {
    draft: statusCountTotals.draft,
    pending_review: statusCountTotals.pendingReview,
    approved: statusCountTotals.approved,
    rejected: statusCountTotals.rejected,
  };

  function handleEditSave(id: string, values: ListingEditValues, resubmit: boolean) {
    const existing = listings!.find((l) => l.id === id);
    const next = updateListing(id, {
      ...values,
      status: resubmit ? "pending_review" : existing?.status,
    });
    setListings(next);
    setEditingListing(null);
  }

  function handleDeleteConfirm() {
    if (!deletingListing) return;
    const next = deleteListing(deletingListing.id);
    setListings(next);
    setDeletingListing(null);
  }

  return (
    <OperatorShell title="My Listings" businessName={state.business.businessName}>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-navy">My Listings</h2>
            <p className="mt-1 font-body text-sm text-text-grey">
              Manage your vehicle, hotel, and restaurant listings in one place.
            </p>
          </div>
          <Link href="/operator/listings/add" className={buttonVariants({ variant: "accent", className: "gap-2" })}>
            <PlusCircle size={16} /> Add New Listing
          </Link>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-white p-4" style={{ boxShadow: "var(--tc-shadow-card)" }}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <FilterPillGroup
              value={category}
              onChange={setCategory}
              options={CATEGORY_TABS.map((tab) => ({ ...tab, count: categoryCounts[tab.id] }))}
            />
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name"
                className="w-full min-w-[200px] rounded-xl border border-navy/10 bg-white py-2.5 pl-8 pr-3 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-navy/10 pt-3">
            <FilterPillGroup
              value={status}
              onChange={setStatus}
              options={STATUS_OPTIONS.map((opt) => ({
                ...opt,
                count: opt.id === "all" ? categoryFiltered.length : statusCounts[opt.id],
              }))}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/40 text-navy">
              <ListChecks size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">
              {hasAnyListings ? "No listings match your filters" : "No listings yet"}
            </h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              {hasAnyListings
                ? "Try a different category, status, or search term."
                : "Add your first vehicle, hotel, or restaurant listing to start appearing in organizer searches."}
            </p>
            {hasAnyListings && hasFiltersApplied ? (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setStatus("all");
                  setSearch("");
                }}
                className="font-body text-sm font-semibold text-orange underline underline-offset-2"
              >
                Clear filters
              </button>
            ) : (
              <Link href="/operator/listings/add" className={buttonVariants({ variant: "accent", className: "mt-1 gap-2" })}>
                <PlusCircle size={16} /> Add Listing
              </Link>
            )}
          </div>
        ) : (
          <ListingsList listings={filtered} formalLevel={formalLevel} onView={setViewingListing} onEdit={setEditingListing} onDelete={setDeletingListing} />
        )}

        {!demo && !hasAnyListings && (
          <p className="font-body text-xs text-text-grey">
            Add <code className="rounded bg-navy/5 px-1 py-0.5">?demo=1</code> to the URL to preview this page with example
            listings.
          </p>
        )}
      </div>

      <ListingDetailDialog listing={viewingListing} formalLevel={formalLevel} onClose={() => setViewingListing(null)} />
      <ListingEditDialog listing={editingListing} onClose={() => setEditingListing(null)} onSave={handleEditSave} />
      <ConfirmDialog
        open={deletingListing !== null}
        title="Delete this draft?"
        description={`"${deletingListing?.name ?? ""}" will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete Draft"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingListing(null)}
      />
    </OperatorShell>
  );
}
