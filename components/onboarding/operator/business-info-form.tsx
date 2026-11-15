"use client";

import { useState } from "react";
import { Building2, Mail, MapPin, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RoleCard } from "@/components/onboarding/role-card";
import { BUSINESS_TYPE_OPTIONS, BusinessType, OperatorBusinessInfo } from "@/lib/operator-onboarding";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Indian mobile numbers: 10 digits, starting 6-9 — matches the pattern
// already assumed elsewhere in this app's phone inputs (+91 prefix shown
// on the login form's Phone/OTP tab).
const PHONE_RE = /^[6-9]\d{9}$/;
const PIN_RE = /^\d{6}$/;

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

interface FieldErrors {
  businessName?: string;
  businessTypes?: string;
  businessPhone?: string;
  businessEmail?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
}

function validate(info: OperatorBusinessInfo): FieldErrors {
  const errors: FieldErrors = {};
  if (!info.businessName.trim()) errors.businessName = "Business name is required.";
  if (info.businessTypes.length === 0) errors.businessTypes = "Select at least one business type.";
  if (!info.businessPhone.trim()) errors.businessPhone = "Business phone is required.";
  else if (!PHONE_RE.test(info.businessPhone)) errors.businessPhone = "Enter a valid 10-digit mobile number.";
  if (!info.businessEmail.trim()) errors.businessEmail = "Business email is required.";
  else if (!EMAIL_RE.test(info.businessEmail)) errors.businessEmail = "Enter a valid email address.";
  if (!info.address.trim()) errors.address = "Address is required.";
  if (!info.city.trim()) errors.city = "City is required.";
  if (!info.state.trim()) errors.state = "State is required.";
  if (!info.pinCode.trim()) errors.pinCode = "PIN code is required.";
  else if (!PIN_RE.test(info.pinCode)) errors.pinCode = "Enter a valid 6-digit PIN code.";
  return errors;
}

interface BusinessInfoFormProps {
  initial: OperatorBusinessInfo;
  onContinue: (info: OperatorBusinessInfo) => void;
}

/** Business types are stored as an array (`BusinessType[]`) rather than a
 *  single value — nothing in this app's existing data model forces a
 *  single-category operator (this is a new type, defined for this feature),
 *  and a real operator plausibly runs more than one kind of business (e.g.
 *  a hotel that also offers transport), so multi-select is both realistic
 *  and no harder to implement cleanly than a single radio choice. */
export function BusinessInfoForm({ initial, onContinue }: BusinessInfoFormProps) {
  const [info, setInfo] = useState<OperatorBusinessInfo>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});

  function update<K extends keyof OperatorBusinessInfo>(key: K, value: OperatorBusinessInfo[K]) {
    setInfo((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function toggleBusinessType(id: BusinessType) {
    setInfo((prev) => ({
      ...prev,
      businessTypes: prev.businessTypes.includes(id)
        ? prev.businessTypes.filter((t) => t !== id)
        : [...prev.businessTypes, id],
    }));
    setErrors((prev) => ({ ...prev, businessTypes: undefined }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate(info);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onContinue(info);
  }

  return (
    // noValidate: without it, the browser's own constraint validation
    // (type="email") intercepts submission before handleSubmit ever runs,
    // producing its native tooltip bubble instead of this form's inline
    // red-text errors — and worse, blocks the submit entirely before the
    // other fields (phone, PIN) ever get checked. validate() above is the
    // single source of truth for every field instead.
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          Tell us about your business
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          This helps organizers find and trust your listings.
        </p>
      </div>

      <Input
        label="Business Name"
        placeholder="Menon Travels & Tours"
        value={info.businessName}
        onChange={(e) => update("businessName", e.target.value)}
        leftElement={<Building2 size={18} />}
        error={errors.businessName}
      />

      <div className="flex flex-col gap-2">
        <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
          Business Type
        </span>
        <div className="flex flex-col gap-2">
          {BUSINESS_TYPE_OPTIONS.map((option) => (
            <RoleCard
              key={option.id}
              icon={<Building2 size={18} />}
              title={option.label}
              description={option.description}
              selected={info.businessTypes.includes(option.id)}
              onSelect={() => toggleBusinessType(option.id)}
            />
          ))}
        </div>
        {errors.businessTypes && (
          <p role="alert" className="font-body text-xs text-destructive">{errors.businessTypes}</p>
        )}
        <p className="font-body text-xs text-text-grey">Select all that apply.</p>
      </div>

      <Input
        label="Business Phone"
        type="tel"
        placeholder="98765 43210"
        value={info.businessPhone}
        onChange={(e) => update("businessPhone", digitsOnly(e.target.value).slice(0, 10))}
        leftElement={<Phone size={18} />}
        error={errors.businessPhone}
        hint="We'll send a verification code to this number in the next step."
      />

      <Input
        label="Business Email"
        type="email"
        placeholder="contact@yourbusiness.com"
        value={info.businessEmail}
        onChange={(e) => update("businessEmail", e.target.value)}
        leftElement={<Mail size={18} />}
        error={errors.businessEmail}
      />

      <Input
        label="Address"
        placeholder="Street, building, locality"
        value={info.address}
        onChange={(e) => update("address", e.target.value)}
        leftElement={<MapPin size={18} />}
        error={errors.address}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="City"
          placeholder="Kochi"
          value={info.city}
          onChange={(e) => update("city", e.target.value)}
          error={errors.city}
        />
        <Input
          label="State"
          placeholder="Kerala"
          value={info.state}
          onChange={(e) => update("state", e.target.value)}
          error={errors.state}
        />
      </div>

      <Input
        label="PIN Code"
        inputMode="numeric"
        placeholder="682001"
        value={info.pinCode}
        onChange={(e) => update("pinCode", digitsOnly(e.target.value).slice(0, 6))}
        error={errors.pinCode}
      />

      <Button type="submit" variant="accent" size="lg" className="w-full">
        Continue to Phone Verification
      </Button>
    </form>
  );
}
