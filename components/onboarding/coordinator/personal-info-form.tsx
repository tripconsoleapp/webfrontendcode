"use client";

import { useState } from "react";
import { MapPin, Phone, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CoordinatorPersonalInfo } from "@/lib/coordinator-onboarding";

const PHONE_RE = /^[6-9]\d{9}$/;

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  city?: string;
}

function validate(info: CoordinatorPersonalInfo): FieldErrors {
  const errors: FieldErrors = {};
  if (!info.fullName.trim()) errors.fullName = "Full name is required.";
  if (!info.phone.trim()) errors.phone = "Phone number is required.";
  else if (!PHONE_RE.test(info.phone)) errors.phone = "Enter a valid 10-digit mobile number.";
  if (!info.city.trim()) errors.city = "City is required.";
  return errors;
}

interface PersonalInfoFormProps {
  initial: CoordinatorPersonalInfo;
  onContinue: (info: CoordinatorPersonalInfo) => void;
}

export function PersonalInfoForm({ initial, onContinue }: PersonalInfoFormProps) {
  const [info, setInfo] = useState<CoordinatorPersonalInfo>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});

  function update<K extends keyof CoordinatorPersonalInfo>(key: K, value: CoordinatorPersonalInfo[K]) {
    setInfo((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validate(info);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onContinue(info);
  }

  return (
    // noValidate — same reason as every other form in this app: without
    // it, native constraint validation (type="tel") would intercept
    // submission before this form's own inline errors ever run, and could
    // trigger a native alert-style popup on some browsers.
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          Tell us about yourself
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          A few details so organizers and admins know who&rsquo;s coordinating on the ground.
        </p>
      </div>

      <Input
        label="Full Name"
        placeholder="Anjali Pillai"
        value={info.fullName}
        onChange={(e) => update("fullName", e.target.value)}
        leftElement={<User size={18} />}
        error={errors.fullName}
      />

      <Input
        label="Phone Number"
        type="tel"
        inputMode="numeric"
        placeholder="98765 43210"
        value={info.phone}
        onChange={(e) => update("phone", digitsOnly(e.target.value).slice(0, 10))}
        leftElement={<Phone size={18} />}
        error={errors.phone}
        hint="We'll send a verification code to this number in the next step."
      />

      <Input
        label="City"
        placeholder="Kochi"
        value={info.city}
        onChange={(e) => update("city", e.target.value)}
        leftElement={<MapPin size={18} />}
        error={errors.city}
      />

      <Button type="submit" variant="accent" size="lg" className="w-full">
        Continue to Phone Verification
      </Button>
    </form>
  );
}
