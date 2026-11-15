"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import { BusinessType } from "@/lib/operator-onboarding";
import { createListing } from "@/lib/operator-listings-mock";
import { CategorySelect } from "@/components/operator/add-listing/category-select";
import { VehicleListingForm, VehicleSubmission } from "@/components/operator/add-listing/vehicle-listing-form";
import { HotelListingForm, HotelSubmission } from "@/components/operator/add-listing/hotel-listing-form";
import { RestaurantListingForm, RestaurantSubmission } from "@/components/operator/add-listing/restaurant-listing-form";
import { ListingSuccess } from "@/components/operator/add-listing/listing-success";

type Step = "category" | "form" | "success";

export function AddListingContent() {
  const { state, loaded } = useOperatorOnboardingState();
  const router = useRouter();

  const [step, setStep] = useState<Step>("category");
  const [category, setCategory] = useState<BusinessType | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdListingName, setCreatedListingName] = useState("");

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
          Complete Operator onboarding first to set up your business and add a listing.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  function handleChangeCategory() {
    setCategory(null);
    setStep("category");
  }

  function handleCancel() {
    router.push("/operator/listings");
  }

  // Every path below creates the listing through the exact same
  // lib/operator-listings-mock.ts#createListing — nothing here invents a
  // second write path per category.
  function finish(name: string, common: { location: string; availability: string; imageUrl?: string }, cat: BusinessType, details: VehicleSubmission["details"] | HotelSubmission["details"] | RestaurantSubmission["details"]) {
    setSubmitting(true);
    createListing({ name, category: cat, location: common.location, availability: common.availability, imageUrl: common.imageUrl, details });
    setCreatedListingName(name);
    setSubmitting(false);
    setStep("success");
  }

  function handleVehicleSubmit(s: VehicleSubmission) {
    finish(s.name, s, "vehicle_provider", s.details);
  }
  function handleHotelSubmit(s: HotelSubmission) {
    finish(s.name, s, "hotel", s.details);
  }
  function handleRestaurantSubmit(s: RestaurantSubmission) {
    finish(s.name, s, "restaurant", s.details);
  }

  const title = step === "success" ? "Listing Submitted" : "Add Listing";

  return (
    <OperatorShell title={title} businessName={state.business.businessName}>
      {step === "category" && (
        <CategorySelect
          onSelect={(c) => {
            setCategory(c);
            setStep("form");
          }}
        />
      )}

      {step === "form" && category === "vehicle_provider" && (
        <VehicleListingForm onChangeCategory={handleChangeCategory} onCancel={handleCancel} onSubmit={handleVehicleSubmit} submitting={submitting} />
      )}
      {step === "form" && category === "hotel" && (
        <HotelListingForm onChangeCategory={handleChangeCategory} onCancel={handleCancel} onSubmit={handleHotelSubmit} submitting={submitting} />
      )}
      {step === "form" && category === "restaurant" && (
        <RestaurantListingForm onChangeCategory={handleChangeCategory} onCancel={handleCancel} onSubmit={handleRestaurantSubmit} submitting={submitting} />
      )}

      {step === "success" && <ListingSuccess listingName={createdListingName} />}
    </OperatorShell>
  );
}
