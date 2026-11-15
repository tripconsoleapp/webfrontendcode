"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormSection, FormFieldFull } from "@/components/operator/add-listing/form-section";
import { FacilitiesCheckboxGroup } from "@/components/operator/add-listing/facilities-checkbox-group";
import { AddListingFormShell } from "@/components/operator/add-listing/add-listing-form-shell";
import { requireText, requirePositiveNumber, requirePinCode, optionalNonNegativeNumber, toNumberOrUndefined } from "@/lib/listing-form-validation";
import { HotelListingDetails } from "@/lib/operator-listings-mock";

const HOTEL_CATEGORIES = ["Budget", "3-Star", "4-Star", "5-Star", "Resort", "Homestay"];
const FACILITY_OPTIONS = ["WiFi", "Parking", "Restaurant", "Swimming Pool", "AC", "Room Service", "Elevator", "Power Backup"];
const MEAL_INCLUSIONS = ["None", "Breakfast Only", "Breakfast + Dinner", "All Meals"];

interface HotelFormValues {
  name: string;
  description: string;
  hotelCategory: string;
  address: string;
  city: string;
  district: string;
  pinCode: string;
  roomTypes: string;
  numberOfRooms: string;
  maxOccupancyPerRoom: string;
  facilities: string[];
  checkInTime: string;
  checkOutTime: string;
  pricePerRoomPerNight: string;
  extraPersonCharge: string;
  mealInclusion: string;
  additionalCharges: string;
  imageUrl: string;
}

const EMPTY_VALUES: HotelFormValues = {
  name: "",
  description: "",
  hotelCategory: HOTEL_CATEGORIES[0],
  address: "",
  city: "",
  district: "",
  pinCode: "",
  roomTypes: "",
  numberOfRooms: "",
  maxOccupancyPerRoom: "",
  facilities: [],
  checkInTime: "12:00",
  checkOutTime: "11:00",
  pricePerRoomPerNight: "",
  extraPersonCharge: "",
  mealInclusion: MEAL_INCLUSIONS[0],
  additionalCharges: "",
  imageUrl: "",
};

export interface HotelSubmission {
  name: string;
  location: string;
  availability: string;
  imageUrl?: string;
  details: HotelListingDetails;
}

interface HotelListingFormProps {
  onChangeCategory: () => void;
  onCancel: () => void;
  onSubmit: (submission: HotelSubmission) => void;
  submitting: boolean;
}

export function HotelListingForm({ onChangeCategory, onCancel, onSubmit, submitting }: HotelListingFormProps) {
  const [values, setValues] = useState<HotelFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Partial<Record<keyof HotelFormValues, string>>>({});

  function update<K extends keyof HotelFormValues>(key: K, value: HotelFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): typeof errors {
    return {
      name: requireText(values.name, "Hotel name"),
      description: requireText(values.description, "Hotel description"),
      address: requireText(values.address, "Address"),
      city: requireText(values.city, "City"),
      district: requireText(values.district, "District"),
      pinCode: requirePinCode(values.pinCode),
      roomTypes: requireText(values.roomTypes, "Room types"),
      numberOfRooms: requirePositiveNumber(values.numberOfRooms, "Number of rooms"),
      maxOccupancyPerRoom: requirePositiveNumber(values.maxOccupancyPerRoom, "Maximum occupancy per room"),
      pricePerRoomPerNight: requirePositiveNumber(values.pricePerRoomPerNight, "Price per room per night"),
      extraPersonCharge: optionalNonNegativeNumber(values.extraPersonCharge, "Extra-person charge"),
    };
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    onSubmit({
      name: values.name.trim(),
      location: `${values.city.trim()}, ${values.district.trim()}`,
      availability: `${values.numberOfRooms} rooms`,
      imageUrl: values.imageUrl.trim() || undefined,
      details: {
        description: values.description.trim(),
        hotelCategory: values.hotelCategory,
        address: values.address.trim(),
        district: values.district.trim(),
        pinCode: values.pinCode.trim(),
        roomTypes: values.roomTypes.trim(),
        numberOfRooms: Number(values.numberOfRooms),
        maxOccupancyPerRoom: Number(values.maxOccupancyPerRoom),
        facilities: values.facilities,
        checkInTime: values.checkInTime,
        checkOutTime: values.checkOutTime,
        pricePerRoomPerNight: Number(values.pricePerRoomPerNight),
        extraPersonCharge: toNumberOrUndefined(values.extraPersonCharge),
        mealInclusion: values.mealInclusion,
        additionalCharges: values.additionalCharges.trim() || undefined,
      },
    });
  }

  const isDirty = JSON.stringify(values) !== JSON.stringify(EMPTY_VALUES);

  return (
    <AddListingFormShell title="Add Hotel Listing" onChangeCategory={onChangeCategory} onCancel={onCancel} onSubmit={handleSubmit} isDirty={isDirty} submitting={submitting}>
      <FormSection title="Basic Information">
        <Input label="Hotel Name *" placeholder="Lakeside Residency" value={values.name} onChange={(e) => update("name", e.target.value)} error={errors.name} />
        <Select label="Hotel Category *" value={values.hotelCategory} onChange={(e) => update("hotelCategory", e.target.value)}>
          {HOTEL_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        <FormFieldFull>
          <Textarea label="Hotel Description *" placeholder="Describe the property, setting, and what makes it suitable for group stays." value={values.description} onChange={(e) => update("description", e.target.value)} error={errors.description} />
        </FormFieldFull>
        <FormFieldFull>
          <Input label="Address *" placeholder="Street, locality" value={values.address} onChange={(e) => update("address", e.target.value)} error={errors.address} />
        </FormFieldFull>
        <Input label="City *" placeholder="Munnar" value={values.city} onChange={(e) => update("city", e.target.value)} error={errors.city} />
        <Input label="District *" placeholder="Idukki" value={values.district} onChange={(e) => update("district", e.target.value)} error={errors.district} />
        <Input label="PIN Code *" inputMode="numeric" placeholder="685612" value={values.pinCode} onChange={(e) => update("pinCode", e.target.value.replace(/\D/g, "").slice(0, 6))} error={errors.pinCode} />
      </FormSection>

      <FormSection title="Accommodation Details">
        <Input label="Room Types *" placeholder="Standard, Deluxe, Suite" value={values.roomTypes} onChange={(e) => update("roomTypes", e.target.value)} error={errors.roomTypes} />
        <Input label="Number of Rooms *" inputMode="numeric" placeholder="18" value={values.numberOfRooms} onChange={(e) => update("numberOfRooms", e.target.value.replace(/\D/g, ""))} error={errors.numberOfRooms} />
        <Input label="Max Occupancy Per Room *" inputMode="numeric" placeholder="3" value={values.maxOccupancyPerRoom} onChange={(e) => update("maxOccupancyPerRoom", e.target.value.replace(/\D/g, ""))} error={errors.maxOccupancyPerRoom} />
        <div />
        <FormFieldFull>
          <FacilitiesCheckboxGroup label="Available Facilities" options={FACILITY_OPTIONS} selected={values.facilities} onChange={(v) => update("facilities", v)} />
        </FormFieldFull>
        <Input label="Check-in Time" type="time" value={values.checkInTime} onChange={(e) => update("checkInTime", e.target.value)} />
        <Input label="Check-out Time" type="time" value={values.checkOutTime} onChange={(e) => update("checkOutTime", e.target.value)} />
      </FormSection>

      <FormSection title="Pricing">
        <Input label="Price Per Room Per Night (₹) *" inputMode="decimal" placeholder="3500" value={values.pricePerRoomPerNight} onChange={(e) => update("pricePerRoomPerNight", e.target.value)} error={errors.pricePerRoomPerNight} />
        <Input label="Extra-Person Charge (₹)" inputMode="decimal" placeholder="If applicable" value={values.extraPersonCharge} onChange={(e) => update("extraPersonCharge", e.target.value)} error={errors.extraPersonCharge} />
        <Select label="Meal Inclusion" value={values.mealInclusion} onChange={(e) => update("mealInclusion", e.target.value)}>
          {MEAL_INCLUSIONS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
        <div />
        <FormFieldFull>
          <Textarea label="Additional Charges / Conditions" placeholder="Taxes, early check-in fees, cancellation policy, etc." value={values.additionalCharges} onChange={(e) => update("additionalCharges", e.target.value)} />
        </FormFieldFull>
      </FormSection>

      <FormSection title="Images" description="Paste an image URL — this demo doesn't upload files to a server.">
        <FormFieldFull>
          <Input label="Hotel Image URL" type="url" placeholder="https://..." value={values.imageUrl} onChange={(e) => update("imageUrl", e.target.value)} />
        </FormFieldFull>
      </FormSection>
    </AddListingFormShell>
  );
}
