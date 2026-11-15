"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormSection, FormFieldFull } from "@/components/operator/add-listing/form-section";
import { FacilitiesCheckboxGroup } from "@/components/operator/add-listing/facilities-checkbox-group";
import { AddListingFormShell } from "@/components/operator/add-listing/add-listing-form-shell";
import { requireText, requirePositiveNumber, requirePinCode } from "@/lib/listing-form-validation";
import { RestaurantListingDetails, DietaryOptions, MealAvailability } from "@/lib/operator-listings-mock";

const CUISINE_TYPES = ["Kerala", "North Indian", "South Indian", "Chinese", "Continental", "Multi-Cuisine"];
const FACILITY_OPTIONS = ["AC Seating", "Outdoor Seating", "Parking", "Live Counter", "Private Dining", "Wheelchair Access"];
const DIETARY_OPTIONS: { id: DietaryOptions; label: string }[] = [
  { id: "veg", label: "Vegetarian Only" },
  { id: "non_veg", label: "Non-Vegetarian Only" },
  { id: "both", label: "Veg & Non-Veg" },
];
const MEAL_OPTIONS: { id: MealAvailability; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
];

interface RestaurantFormValues {
  name: string;
  description: string;
  cuisineType: string;
  address: string;
  city: string;
  district: string;
  pinCode: string;
  seatingCapacity: string;
  facilities: string[];
  dietaryOptions: DietaryOptions;
  mealAvailability: MealAvailability[];
  pricePerPerson: string;
  mealPackagePricing: string;
  additionalCharges: string;
  imageUrl: string;
}

const EMPTY_VALUES: RestaurantFormValues = {
  name: "",
  description: "",
  cuisineType: CUISINE_TYPES[0],
  address: "",
  city: "",
  district: "",
  pinCode: "",
  seatingCapacity: "",
  facilities: [],
  dietaryOptions: "both",
  mealAvailability: [],
  pricePerPerson: "",
  mealPackagePricing: "",
  additionalCharges: "",
  imageUrl: "",
};

export interface RestaurantSubmission {
  name: string;
  location: string;
  availability: string;
  imageUrl?: string;
  details: RestaurantListingDetails;
}

interface RestaurantListingFormProps {
  onChangeCategory: () => void;
  onCancel: () => void;
  onSubmit: (submission: RestaurantSubmission) => void;
  submitting: boolean;
}

export function RestaurantListingForm({ onChangeCategory, onCancel, onSubmit, submitting }: RestaurantListingFormProps) {
  const [values, setValues] = useState<RestaurantFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Partial<Record<keyof RestaurantFormValues, string>>>({});
  const [mealError, setMealError] = useState<string | undefined>();

  function update<K extends keyof RestaurantFormValues>(key: K, value: RestaurantFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate() {
    const nextErrors = {
      name: requireText(values.name, "Restaurant name"),
      description: requireText(values.description, "Description"),
      address: requireText(values.address, "Address"),
      city: requireText(values.city, "City"),
      district: requireText(values.district, "District"),
      pinCode: requirePinCode(values.pinCode),
      seatingCapacity: requirePositiveNumber(values.seatingCapacity, "Seating capacity"),
      pricePerPerson: requirePositiveNumber(values.pricePerPerson, "Price per person"),
    };
    const nextMealError = values.mealAvailability.length === 0 ? "Select at least one meal." : undefined;
    return { nextErrors, nextMealError };
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { nextErrors, nextMealError } = validate();
    setErrors(nextErrors);
    setMealError(nextMealError);
    if (Object.values(nextErrors).some(Boolean) || nextMealError) return;

    onSubmit({
      name: values.name.trim(),
      location: `${values.city.trim()}, ${values.district.trim()}`,
      availability: `Seats up to ${values.seatingCapacity}`,
      imageUrl: values.imageUrl.trim() || undefined,
      details: {
        description: values.description.trim(),
        cuisineType: values.cuisineType,
        address: values.address.trim(),
        district: values.district.trim(),
        pinCode: values.pinCode.trim(),
        seatingCapacity: Number(values.seatingCapacity),
        facilities: values.facilities,
        dietaryOptions: values.dietaryOptions,
        mealAvailability: values.mealAvailability,
        pricePerPerson: Number(values.pricePerPerson),
        mealPackagePricing: values.mealPackagePricing.trim() || undefined,
        additionalCharges: values.additionalCharges.trim() || undefined,
      },
    });
  }

  function toggleMeal(id: MealAvailability) {
    update("mealAvailability", values.mealAvailability.includes(id) ? values.mealAvailability.filter((m) => m !== id) : [...values.mealAvailability, id]);
    setMealError(undefined);
  }

  const isDirty = JSON.stringify(values) !== JSON.stringify(EMPTY_VALUES);

  return (
    <AddListingFormShell title="Add Restaurant Listing" onChangeCategory={onChangeCategory} onCancel={onCancel} onSubmit={handleSubmit} isDirty={isDirty} submitting={submitting}>
      <FormSection title="Basic Information">
        <Input label="Restaurant Name *" placeholder="Green Leaf Family Restaurant" value={values.name} onChange={(e) => update("name", e.target.value)} error={errors.name} />
        <Select label="Cuisine Type *" value={values.cuisineType} onChange={(e) => update("cuisineType", e.target.value)}>
          {CUISINE_TYPES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        <FormFieldFull>
          <Textarea label="Description *" placeholder="Describe the restaurant, ambience, and group-dining suitability." value={values.description} onChange={(e) => update("description", e.target.value)} error={errors.description} />
        </FormFieldFull>
        <FormFieldFull>
          <Input label="Address *" placeholder="Street, locality" value={values.address} onChange={(e) => update("address", e.target.value)} error={errors.address} />
        </FormFieldFull>
        <Input label="City *" placeholder="Thrissur" value={values.city} onChange={(e) => update("city", e.target.value)} error={errors.city} />
        <Input label="District *" placeholder="Thrissur" value={values.district} onChange={(e) => update("district", e.target.value)} error={errors.district} />
        <Input label="PIN Code *" inputMode="numeric" placeholder="680001" value={values.pinCode} onChange={(e) => update("pinCode", e.target.value.replace(/\D/g, "").slice(0, 6))} error={errors.pinCode} />
      </FormSection>

      <FormSection title="Restaurant Details">
        <Input label="Seating Capacity *" inputMode="numeric" placeholder="80" value={values.seatingCapacity} onChange={(e) => update("seatingCapacity", e.target.value.replace(/\D/g, ""))} error={errors.seatingCapacity} />
        <Select label="Dietary Options *" value={values.dietaryOptions} onChange={(e) => update("dietaryOptions", e.target.value as DietaryOptions)}>
          {DIETARY_OPTIONS.map((d) => (
            <option key={d.id} value={d.id}>{d.label}</option>
          ))}
        </Select>
        <FormFieldFull>
          <FacilitiesCheckboxGroup label="Restaurant Facilities" options={FACILITY_OPTIONS} selected={values.facilities} onChange={(v) => update("facilities", v)} />
        </FormFieldFull>
        <FormFieldFull>
          <div className="flex flex-col gap-1.5">
            <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Meal Availability *</span>
            <div className="flex flex-wrap gap-2">
              {MEAL_OPTIONS.map((m) => {
                const active = values.mealAvailability.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleMeal(m.id)}
                    className={`rounded-full border px-3 py-1.5 font-body text-sm font-medium transition-colors ${
                      active ? "border-orange bg-orange/10 text-orange" : "border-navy/15 text-navy/70 hover:bg-navy/5"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            {mealError && <p role="alert" className="font-body text-xs text-destructive">{mealError}</p>}
          </div>
        </FormFieldFull>
      </FormSection>

      <FormSection title="Pricing">
        <Input label="Price Per Person (₹) *" inputMode="decimal" placeholder="450" value={values.pricePerPerson} onChange={(e) => update("pricePerPerson", e.target.value)} error={errors.pricePerPerson} />
        <div />
        <FormFieldFull>
          <Textarea label="Meal / Package Pricing" placeholder="E.g. Thali packages, buffet rates, group discounts" value={values.mealPackagePricing} onChange={(e) => update("mealPackagePricing", e.target.value)} />
        </FormFieldFull>
        <FormFieldFull>
          <Textarea label="Additional Charges / Conditions" placeholder="Service charge, advance booking requirements, etc." value={values.additionalCharges} onChange={(e) => update("additionalCharges", e.target.value)} />
        </FormFieldFull>
      </FormSection>

      <FormSection title="Images" description="Paste an image URL — this demo doesn't upload files to a server.">
        <FormFieldFull>
          <Input label="Restaurant Image URL" type="url" placeholder="https://..." value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} />
        </FormFieldFull>
      </FormSection>
    </AddListingFormShell>
  );
}
