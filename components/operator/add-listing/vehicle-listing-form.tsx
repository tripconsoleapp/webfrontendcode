"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { FormSection, FormFieldFull } from "@/components/operator/add-listing/form-section";
import { FacilitiesCheckboxGroup } from "@/components/operator/add-listing/facilities-checkbox-group";
import { MultiStepFormShell } from "@/components/operator/add-listing/multi-step-form-shell";
import { ReviewSection, ReviewRow } from "@/components/operator/add-listing/review-summary";
import { ListingImage } from "@/components/operator/listing-image";
import { requireText, requirePositiveNumber, optionalNonNegativeNumber, toNumberOrUndefined } from "@/lib/listing-form-validation";
import { VehicleListingDetails } from "@/lib/operator-listings-mock";

const VEHICLE_TYPES = ["Bus", "Mini Bus", "Traveller", "Car", "Tempo Traveller", "Other"];
const FACILITY_OPTIONS = ["Music System", "Charging Point", "Pushback Seats", "Blanket", "Water Bottle", "First Aid Kit"];

interface VehicleFormValues {
  name: string;
  vehicleType: string;
  registrationNumber: string;
  seatingCapacity: string;
  description: string;
  ac: boolean;
  facilities: string[];
  luggageCapacity: string;
  location: string;
  perDayPrice: string;
  perKmPrice: string;
  driverAllowance: string;
  additionalCharges: string;
  imageUrl: string;
}

const EMPTY_VALUES: VehicleFormValues = {
  name: "",
  vehicleType: VEHICLE_TYPES[0],
  registrationNumber: "",
  seatingCapacity: "",
  description: "",
  ac: false,
  facilities: [],
  luggageCapacity: "",
  location: "",
  perDayPrice: "",
  perKmPrice: "",
  driverAllowance: "",
  additionalCharges: "",
  imageUrl: "",
};

export interface VehicleSubmission {
  name: string;
  location: string;
  availability: string;
  imageUrl?: string;
  details: VehicleListingDetails;
}

interface VehicleListingFormProps {
  onChangeCategory: () => void;
  onCancel: () => void;
  onSubmit: (submission: VehicleSubmission) => void;
  submitting: boolean;
}

type FieldKey = keyof VehicleFormValues;
type Errors = Partial<Record<FieldKey, string>>;

const STEP_TITLES = ["Basic Information", "Vehicle Details", "Pricing", "Images", "Review & Submit"];
const STEP_FIELDS: FieldKey[][] = [
  ["name", "registrationNumber", "seatingCapacity", "description"],
  ["luggageCapacity", "location"],
  ["perDayPrice", "perKmPrice", "driverAllowance"],
  [],
];

export function VehicleListingForm({ onChangeCategory, onCancel, onSubmit, submitting }: VehicleListingFormProps) {
  const [values, setValues] = useState<VehicleFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(0);

  function update<K extends FieldKey>(key: K, value: VehicleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): Errors {
    return {
      name: requireText(values.name, "Listing name"),
      registrationNumber: requireText(values.registrationNumber, "Registration number"),
      seatingCapacity: requirePositiveNumber(values.seatingCapacity, "Seating capacity"),
      description: requireText(values.description, "Vehicle description"),
      luggageCapacity: requireText(values.luggageCapacity, "Luggage capacity"),
      location: requireText(values.location, "Operating city"),
      perDayPrice: requirePositiveNumber(values.perDayPrice, "Per-day rental price"),
      perKmPrice: optionalNonNegativeNumber(values.perKmPrice, "Per-kilometre price"),
      driverAllowance: optionalNonNegativeNumber(values.driverAllowance, "Driver allowance"),
    };
  }

  function firstInvalidStep(allErrors: Errors): number | null {
    for (let i = 0; i < STEP_FIELDS.length; i++) {
      if (STEP_FIELDS[i].some((key) => allErrors[key])) return i;
    }
    return null;
  }

  function handleNext() {
    const allErrors = validate();
    const keys = STEP_FIELDS[step];
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, allErrors[k]])) }));
    if (keys.some((k) => allErrors[k])) return;
    setStep((s) => s + 1);
  }

  function handleBack() {
    setStep((s) => Math.max(0, s - 1));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    const invalidStep = firstInvalidStep(nextErrors);
    if (invalidStep !== null) {
      setStep(invalidStep);
      return;
    }

    onSubmit({
      name: values.name.trim(),
      location: values.location.trim(),
      availability: `${values.seatingCapacity} seats`,
      imageUrl: values.imageUrl.trim() || undefined,
      details: {
        vehicleType: values.vehicleType,
        registrationNumber: values.registrationNumber.trim(),
        seatingCapacity: Number(values.seatingCapacity),
        description: values.description.trim(),
        ac: values.ac,
        facilities: values.facilities,
        luggageCapacity: values.luggageCapacity.trim(),
        perDayPrice: Number(values.perDayPrice),
        perKmPrice: toNumberOrUndefined(values.perKmPrice),
        driverAllowance: toNumberOrUndefined(values.driverAllowance),
        additionalCharges: values.additionalCharges.trim() || undefined,
      },
    });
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
          <Input label="Listing Name *" placeholder="AC Sleeper Coach — 40 Seater" value={values.name} onChange={(e) => update("name", e.target.value)} error={errors.name} />
          <Select label="Vehicle Type *" value={values.vehicleType} onChange={(e) => update("vehicleType", e.target.value)}>
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
          <Input label="Registration Number *" placeholder="KL-07-AB-1234" value={values.registrationNumber} onChange={(e) => update("registrationNumber", e.target.value)} error={errors.registrationNumber} />
          <Input label="Seating Capacity *" inputMode="numeric" placeholder="40" value={values.seatingCapacity} onChange={(e) => update("seatingCapacity", e.target.value.replace(/\D/g, ""))} error={errors.seatingCapacity} />
          <FormFieldFull>
            <Textarea label="Vehicle Description *" placeholder="Describe the vehicle's condition, age, and anything organizers should know." value={values.description} onChange={(e) => update("description", e.target.value)} error={errors.description} />
          </FormFieldFull>
        </FormSection>
      )}

      {step === 1 && (
        <FormSection title="Vehicle Details" description="Comfort, capacity, and where you operate.">
          <div className="flex items-center justify-between rounded-xl border border-navy/10 px-4 py-3 sm:col-span-2">
            <span className="font-body text-sm text-navy">Air Conditioned</span>
            <Switch checked={values.ac} onCheckedChange={(v) => update("ac", v)} label="AC / Non-AC" />
          </div>
          <FormFieldFull>
            <FacilitiesCheckboxGroup label="Available Facilities" options={FACILITY_OPTIONS} selected={values.facilities} onChange={(v) => update("facilities", v)} />
          </FormFieldFull>
          <Input label="Luggage Capacity *" placeholder="Large boot + roof carrier" value={values.luggageCapacity} onChange={(e) => update("luggageCapacity", e.target.value)} error={errors.luggageCapacity} />
          <Input label="Operating City *" placeholder="Kochi, Kerala" value={values.location} onChange={(e) => update("location", e.target.value)} error={errors.location} />
        </FormSection>
      )}

      {step === 2 && (
        <FormSection title="Pricing" description="What organizers will be quoted.">
          <Input label="Per-Day Rental Price (₹) *" inputMode="decimal" placeholder="8000" value={values.perDayPrice} onChange={(e) => update("perDayPrice", e.target.value)} error={errors.perDayPrice} />
          <Input label="Per-Kilometre Price (₹)" inputMode="decimal" placeholder="If applicable" value={values.perKmPrice} onChange={(e) => update("perKmPrice", e.target.value)} error={errors.perKmPrice} />
          <Input label="Driver Allowance (₹)" inputMode="decimal" placeholder="If applicable" value={values.driverAllowance} onChange={(e) => update("driverAllowance", e.target.value)} error={errors.driverAllowance} />
          <FormFieldFull>
            <Textarea label="Additional Charges / Conditions" placeholder="Tolls, parking, night charges, minimum booking days, etc." value={values.additionalCharges} onChange={(e) => update("additionalCharges", e.target.value)} />
          </FormFieldFull>
        </FormSection>
      )}

      {step === 3 && (
        <FormSection title="Images" description="Paste an image URL — this demo doesn't upload files to a server.">
          <FormFieldFull>
            <Input label="Vehicle Image URL" type="url" placeholder="https://..." value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} />
          </FormFieldFull>
        </FormSection>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-4">
          <ListingImage src={values.imageUrl || undefined} alt="" className="h-44 w-full" />
          <ReviewSection title="Basic Information">
            <ReviewRow label="Listing Name" value={values.name} />
            <ReviewRow label="Vehicle Type" value={values.vehicleType} />
            <ReviewRow label="Registration Number" value={values.registrationNumber} />
            <ReviewRow label="Seating Capacity" value={values.seatingCapacity && `${values.seatingCapacity} seats`} />
            <ReviewRow label="Description" value={values.description} />
          </ReviewSection>
          <ReviewSection title="Vehicle Details">
            <ReviewRow label="Air Conditioned" value={values.ac ? "Yes" : "No"} />
            <ReviewRow label="Facilities" value={values.facilities.join(", ")} />
            <ReviewRow label="Luggage Capacity" value={values.luggageCapacity} />
            <ReviewRow label="Operating City" value={values.location} />
          </ReviewSection>
          <ReviewSection title="Pricing">
            <ReviewRow label="Per-Day Rental Price" value={values.perDayPrice && `₹${values.perDayPrice}`} />
            <ReviewRow label="Per-Kilometre Price" value={values.perKmPrice && `₹${values.perKmPrice}`} />
            <ReviewRow label="Driver Allowance" value={values.driverAllowance && `₹${values.driverAllowance}`} />
            <ReviewRow label="Additional Charges" value={values.additionalCharges} />
          </ReviewSection>
        </div>
      )}
    </MultiStepFormShell>
  );
}
