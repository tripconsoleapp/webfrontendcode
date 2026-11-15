"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { FormSection, FormFieldFull } from "@/components/operator/add-listing/form-section";
import { FacilitiesCheckboxGroup } from "@/components/operator/add-listing/facilities-checkbox-group";
import { AddListingFormShell } from "@/components/operator/add-listing/add-listing-form-shell";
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

export function VehicleListingForm({ onChangeCategory, onCancel, onSubmit, submitting }: VehicleListingFormProps) {
  const [values, setValues] = useState<VehicleFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Partial<Record<keyof VehicleFormValues, string>>>({});

  function update<K extends keyof VehicleFormValues>(key: K, value: VehicleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): typeof errors {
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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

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
    <AddListingFormShell title="Add Vehicle Listing" onChangeCategory={onChangeCategory} onCancel={onCancel} onSubmit={handleSubmit} isDirty={isDirty} submitting={submitting}>
      <FormSection title="Basic Information">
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

      <FormSection title="Vehicle Details">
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

      <FormSection title="Pricing">
        <Input label="Per-Day Rental Price (₹) *" inputMode="decimal" placeholder="8000" value={values.perDayPrice} onChange={(e) => update("perDayPrice", e.target.value)} error={errors.perDayPrice} />
        <Input label="Per-Kilometre Price (₹)" inputMode="decimal" placeholder="If applicable" value={values.perKmPrice} onChange={(e) => update("perKmPrice", e.target.value)} error={errors.perKmPrice} />
        <Input label="Driver Allowance (₹)" inputMode="decimal" placeholder="If applicable" value={values.driverAllowance} onChange={(e) => update("driverAllowance", e.target.value)} error={errors.driverAllowance} />
        <FormFieldFull>
          <Textarea label="Additional Charges / Conditions" placeholder="Tolls, parking, night charges, minimum booking days, etc." value={values.additionalCharges} onChange={(e) => update("additionalCharges", e.target.value)} />
        </FormFieldFull>
      </FormSection>

      <FormSection title="Images" description="Paste an image URL — this demo doesn't upload files to a server.">
        <FormFieldFull>
          <Input label="Vehicle Image URL" type="url" placeholder="https://..." value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} />
        </FormFieldFull>
      </FormSection>
    </AddListingFormShell>
  );
}
