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

  const counts = getListingCounts(listings);
  const formalLevel = getFormalVerificationLevel(state);
  const hasAnyListings = listings.length > 0;
  const hasFiltersApplied = category !== "all" || status !== "all" || search.trim().length > 0;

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

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Listings", value: counts.total },
            { label: "Active Listings", value: counts.approved },
            { label: "Pending Review", value: counts.pendingReview },
            { label: "Rejected Listings", value: counts.rejected },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-navy/10 bg-white p-6">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{stat.label}</p>
              <p className="mt-2 font-heading text-2xl font-bold text-navy">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`rounded-full px-3.5 py-2 font-body text-sm font-medium transition-colors ${
                  category === tab.id ? "bg-navy text-white" : "text-navy/70 hover:bg-navy/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="rounded-xl border border-navy/10 bg-white px-3 py-2.5 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name"
                className="w-full min-w-[180px] rounded-xl border border-navy/10 bg-white py-2.5 pl-8 pr-3 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
              />
            </div>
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
