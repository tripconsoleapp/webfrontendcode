"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormSection, FormFieldFull } from "@/components/operator/add-listing/form-section";
import { FacilitiesCheckboxGroup } from "@/components/operator/add-listing/facilities-checkbox-group";
import { MultiStepFormShell } from "@/components/operator/add-listing/multi-step-form-shell";
import { ReviewSection, ReviewRow } from "@/components/operator/add-listing/review-summary";
import { ListingImage } from "@/components/operator/listing-image";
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
const DIETARY_LABEL = Object.fromEntries(DIETARY_OPTIONS.map((d) => [d.id, d.label]));
const MEAL_LABEL = Object.fromEntries(MEAL_OPTIONS.map((m) => [m.id, m.label]));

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

type FieldKey = keyof RestaurantFormValues;
type Errors = Partial<Record<FieldKey, string>>;

const STEP_TITLES = ["Basic Information", "Restaurant Details", "Pricing", "Images", "Review & Submit"];
const STEP_FIELDS: FieldKey[][] = [
  ["name", "description", "address", "city", "district", "pinCode"],
  ["seatingCapacity"],
  ["pricePerPerson"],
  [],
];

export function RestaurantListingForm({ onChangeCategory, onCancel, onSubmit, submitting }: RestaurantListingFormProps) {
  const [values, setValues] = useState<RestaurantFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Errors>({});
  const [mealError, setMealError] = useState<string | undefined>();
  const [step, setStep] = useState(0);

  function update<K extends FieldKey>(key: K, value: RestaurantFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): Errors {
    return {
      name: requireText(values.name, "Restaurant name"),
      description: requireText(values.description, "Description"),
      address: requireText(values.address, "Address"),
      city: requireText(values.city, "City"),
      district: requireText(values.district, "District"),
      pinCode: requirePinCode(values.pinCode),
      seatingCapacity: requirePositiveNumber(values.seatingCapacity, "Seating capacity"),
      pricePerPerson: requirePositiveNumber(values.pricePerPerson, "Price per person"),
    };
  }

  function validateMeal(): string | undefined {
    return values.mealAvailability.length === 0 ? "Select at least one meal." : undefined;
  }

  function firstInvalidStep(allErrors: Errors, mealInvalid: boolean): number | null {
    for (let i = 0; i < STEP_FIELDS.length; i++) {
      if (STEP_FIELDS[i].some((key) => allErrors[key])) return i;
      // Meal availability is validated alongside step 1 (Restaurant Details).
      if (i === 1 && mealInvalid) return i;
    }
    return null;
  }

  function handleNext() {
    const allErrors = validate();
    const keys = STEP_FIELDS[step];
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, allErrors[k]])) }));
    let blocked = keys.some((k) => allErrors[k]);
    if (step === 1) {
      const nextMealError = validateMeal();
      setMealError(nextMealError);
      blocked = blocked || Boolean(nextMealError);
    }
    if (blocked) return;
    setStep((s) => s + 1);
  }

  function handleBack() {
    setStep((s) => Math.max(0, s - 1));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate();
    const nextMealError = validateMeal();
    setErrors(nextErrors);
    setMealError(nextMealError);
    const invalidStep = firstInvalidStep(nextErrors, Boolean(nextMealError));
    if (invalidStep !== null) {
      setStep(invalidStep);
      return;
    }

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
    <MultiStepFormShell
      stepTitles={STEP_TITLES}
      currentStep={step}
      onChangeCategory={onChangeCategory}
      onCancel={onCancel}
      onBack={handleBack}
      onNext={handleNext}
      onSubmit={handleSubmit}
      isDirty={isDirty}
      submitting={submitting}
    >
      {step === 0 && (
        <FormSection title="Basic Information" description="What organizers will see first.">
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
      )}

      {step === 1 && (
        <FormSection title="Restaurant Details" description="Capacity, dietary options, and when you serve.">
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
      )}

      {step === 2 && (
        <FormSection title="Pricing" description="What organizers will be quoted.">
          <Input label="Price Per Person (₹) *" inputMode="decimal" placeholder="450" value={values.pricePerPerson} onChange={(e) => update("pricePerPerson", e.target.value)} error={errors.pricePerPerson} />
          <div />
          <FormFieldFull>
            <Textarea label="Meal / Package Pricing" placeholder="E.g. Thali packages, buffet rates, group discounts" value={values.mealPackagePricing} onChange={(e) => update("mealPackagePricing", e.target.value)} />
          </FormFieldFull>
          <FormFieldFull>
            <Textarea label="Additional Charges / Conditions" placeholder="Service charge, advance booking requirements, etc." value={values.additionalCharges} onChange={(e) => update("additionalCharges", e.target.value)} />
          </FormFieldFull>
        </FormSection>
      )}

      {step === 3 && (
        <FormSection title="Images" description="Paste an image URL — this demo doesn't upload files to a server.">
          <FormFieldFull>
            <Input label="Restaurant Image URL" type="url" placeholder="https://..." value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} />
          </FormFieldFull>
        </FormSection>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-4">
          <ListingImage src={values.imageUrl || undefined} alt="" className="h-44 w-full" />
          <ReviewSection title="Basic Information">
            <ReviewRow label="Restaurant Name" value={values.name} />
            <ReviewRow label="Cuisine Type" value={values.cuisineType} />
            <ReviewRow label="Description" value={values.description} />
            <ReviewRow label="Address" value={values.address} />
            <ReviewRow label="City / District" value={values.city && values.district && `${values.city}, ${values.district}`} />
            <ReviewRow label="PIN Code" value={values.pinCode} />
          </ReviewSection>
          <ReviewSection title="Restaurant Details">
            <ReviewRow label="Seating Capacity" value={values.seatingCapacity} />
            <ReviewRow label="Dietary Options" value={DIETARY_LABEL[values.dietaryOptions]} />
            <ReviewRow label="Facilities" value={values.facilities.join(", ")} />
            <ReviewRow label="Meal Availability" value={values.mealAvailability.map((m) => MEAL_LABEL[m]).join(", ")} />
          </ReviewSection>
          <ReviewSection title="Pricing">
            <ReviewRow label="Price Per Person" value={values.pricePerPerson && `₹${values.pricePerPerson}`} />
            <ReviewRow label="Meal / Package Pricing" value={values.mealPackagePricing} />
            <ReviewRow label="Additional Charges" value={values.additionalCharges} />
          </ReviewSection>
        </div>
      )}
    </MultiStepFormShell>
  );
}
