"use client";

import { useState } from "react";
import { Briefcase, Phone, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormFieldFull } from "@/components/operator/add-listing/form-section";
import { ProfileSection } from "@/components/shared/profile-section";
import { useLeaveGuard } from "@/components/operator/add-listing/use-leave-guard";
import { BUSINESS_TYPE_OPTIONS, BusinessType, OperatorBusinessInfo } from "@/lib/operator-onboarding";

// Same validation rules as components/onboarding/operator/business-info-form.tsx
// (the original onboarding step) — duplicated rather than shared, matching
// this project's established convention of each form owning its own
// validate() (see every Add Listing form), so a change to one form's rules
// never silently changes another's.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const PIN_RE = /^\d{6}$/;
const URL_RE = /^https?:\/\/.+/i;
const CURRENT_YEAR = new Date().getFullYear();

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

interface FieldErrors {
  businessName?: string;
  businessTypes?: string;
  businessEmail?: string;
  businessPhone?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  yearOfEstablishment?: string;
  websiteUrl?: string;
}

function validate(info: OperatorBusinessInfo): FieldErrors {
  const errors: FieldErrors = {};
  if (!info.businessName.trim()) errors.businessName = "Business name is required.";
  if (info.businessTypes.length === 0) errors.businessTypes = "Select at least one business category.";
  if (!info.businessEmail.trim()) errors.businessEmail = "Business email is required.";
  else if (!EMAIL_RE.test(info.businessEmail)) errors.businessEmail = "Enter a valid email address.";
  if (!info.businessPhone.trim()) errors.businessPhone = "Business phone is required.";
  else if (!PHONE_RE.test(info.businessPhone)) errors.businessPhone = "Enter a valid 10-digit mobile number.";
  if (!info.address.trim()) errors.address = "Address is required.";
  if (!info.city.trim()) errors.city = "City is required.";
  if (!info.state.trim()) errors.state = "State is required.";
  if (!info.pinCode.trim()) errors.pinCode = "PIN code is required.";
  else if (!PIN_RE.test(info.pinCode)) errors.pinCode = "Enter a valid 6-digit PIN code.";
  // Both optional — only validated when the operator actually fills them in.
  if (info.yearOfEstablishment?.trim()) {
    const year = Number(info.yearOfEstablishment);
    if (!/^\d{4}$/.test(info.yearOfEstablishment.trim()) || year < 1900 || year > CURRENT_YEAR) {
      errors.yearOfEstablishment = `Enter a valid 4-digit year (1900–${CURRENT_YEAR}).`;
    }
  }
  if (info.websiteUrl?.trim() && !URL_RE.test(info.websiteUrl.trim())) {
    errors.websiteUrl = "Enter a full URL starting with http:// or https://.";
  }
  return errors;
}

interface ProfileEditFormProps {
  initial: OperatorBusinessInfo;
  onSave: (info: OperatorBusinessInfo) => void;
  onCancel: () => void;
}

export function ProfileEditForm({ initial, onSave, onCancel }: ProfileEditFormProps) {
  const [info, setInfo] = useState<OperatorBusinessInfo>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});

  const isDirty = JSON.stringify(info) !== JSON.stringify(initial);
  const { confirmOpen, guardedLeave, confirmLeave, cancelLeave } = useLeaveGuard(isDirty);

  function update<K extends keyof OperatorBusinessInfo>(key: K, value: OperatorBusinessInfo[K]) {
    setInfo((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function toggleBusinessType(id: BusinessType) {
    setInfo((prev) => ({
      ...prev,
      businessTypes: prev.businessTypes.includes(id) ? prev.businessTypes.filter((t) => t !== id) : [...prev.businessTypes, id],
    }));
    setErrors((prev) => ({ ...prev, businessTypes: undefined }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate(info);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSave(info);
  }

  return (
    // noValidate — same reason as every other form in this app (Add
    // Listing, onboarding's own Business Info step): without it, native
    // type="email"/type="url" constraint validation intercepts submission
    // before this form's own inline errors ever run.
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <ProfileSection title="Business Information" icon={<Briefcase size={15} />} variant="operator">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Registered Business Name *" value={info.businessName} onChange={(e) => update("businessName", e.target.value)} error={errors.businessName} />
          <Input label="Business Email *" type="email" value={info.businessEmail} onChange={(e) => update("businessEmail", e.target.value)} error={errors.businessEmail} />
          <Input
            label="Business Phone *"
            type="tel"
            inputMode="numeric"
            value={info.businessPhone}
            onChange={(e) => update("businessPhone", digitsOnly(e.target.value).slice(0, 10))}
            error={errors.businessPhone}
            hint="10-digit mobile number, no country code."
          />
          <Input label="PIN Code *" inputMode="numeric" value={info.pinCode} onChange={(e) => update("pinCode", digitsOnly(e.target.value).slice(0, 6))} error={errors.pinCode} />
          <FormFieldFull>
            <Input label="Address *" value={info.address} onChange={(e) => update("address", e.target.value)} error={errors.address} />
          </FormFieldFull>
          <Input label="City *" value={info.city} onChange={(e) => update("city", e.target.value)} error={errors.city} />
          <Input label="State *" value={info.state} onChange={(e) => update("state", e.target.value)} error={errors.state} />
          <Input
            label="Year of Establishment"
            inputMode="numeric"
            placeholder="2015"
            value={info.yearOfEstablishment ?? ""}
            onChange={(e) => update("yearOfEstablishment", digitsOnly(e.target.value).slice(0, 4))}
            error={errors.yearOfEstablishment}
          />
          <Input
            label="Website URL"
            type="url"
            placeholder="https://yourbusiness.com"
            value={info.websiteUrl ?? ""}
            onChange={(e) => update("websiteUrl", e.target.value)}
            error={errors.websiteUrl}
          />
          <FormFieldFull>
            <Textarea
              label="Business Description"
              placeholder="A short description organizers will see — what you offer, your experience, and anything that sets you apart."
              value={info.businessDescription ?? ""}
              onChange={(e) => update("businessDescription", e.target.value)}
            />
          </FormFieldFull>
        </div>
      </ProfileSection>

      <ProfileSection title="Business Categories" description="Select every category your business operates under." icon={<Tag size={15} />} variant="operator">
        <div className="flex flex-wrap gap-2">
          {BUSINESS_TYPE_OPTIONS.map((option) => {
            const active = info.businessTypes.includes(option.id);
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleBusinessType(option.id)}
                className={`rounded-full border px-4 py-2 font-body text-sm font-medium transition-colors ${
                  active ? "border-orange bg-orange/10 text-orange" : "border-navy/15 text-navy/70 hover:bg-navy/5"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {errors.businessTypes && <p role="alert" className="mt-1.5 font-body text-xs text-destructive">{errors.businessTypes}</p>}
      </ProfileSection>

      <ProfileSection
        title="Contact Information"
        description="Phone, email, and address are set in Business Information above — add who organizers and admins should reach out to by name."
        icon={<Phone size={15} />}
        variant="operator"
      >
        <Input
          label="Primary Contact Person"
          placeholder="Optional"
          value={info.contactPersonName ?? ""}
          onChange={(e) => update("contactPersonName", e.target.value)}
        />
      </ProfileSection>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => guardedLeave(onCancel)}
          className="flex-1 rounded-full border border-navy/15 py-3 font-body text-sm font-medium text-navy hover:bg-navy/5 sm:flex-none sm:px-8"
        >
          Cancel
        </button>
        <Button type="submit" variant="accent" className="flex-1 sm:flex-none sm:px-8">
          Save Changes
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Discard these changes?"
        description="Your edits haven't been saved. If you leave now, they'll be lost."
        confirmLabel="Discard"
        destructive
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </form>
  );
}
