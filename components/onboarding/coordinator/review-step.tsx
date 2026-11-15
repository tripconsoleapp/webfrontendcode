"use client";

import { CheckCircle2, MapPin, Pencil, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoordinatorPersonalInfo, CoordinatorWorkPreferences } from "@/lib/coordinator-onboarding";

interface ReviewStepProps {
  personal: CoordinatorPersonalInfo;
  preferences: CoordinatorWorkPreferences;
  onEditPersonal: () => void;
  onEditPreferences: () => void;
  onComplete: () => void;
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-navy/40">{icon}</span>
      <div>
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{label}</p>
        <p className="font-body text-sm text-navy">{value}</p>
      </div>
    </div>
  );
}

export function ReviewStep({ personal, preferences, onEditPersonal, onEditPreferences, onComplete }: ReviewStepProps) {
  const allLanguages = [...preferences.languages, ...(preferences.otherLanguage ? [preferences.otherLanguage] : [])];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          Review your details
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          Make sure everything looks right before you complete registration.
        </p>
      </div>

      <div className="rounded-2xl border border-navy/10 bg-white p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy/60">Personal Information</h3>
          <button type="button" onClick={onEditPersonal} className="flex items-center gap-1.5 font-body text-xs font-semibold text-orange hover:underline">
            <Pencil size={12} /> Edit
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <Row icon={<User size={16} />} label="Full Name" value={personal.fullName} />
          <Row icon={<Phone size={16} />} label="Phone Number" value={`+91 ${personal.phone}`} />
          <Row icon={<MapPin size={16} />} label="City" value={personal.city} />
          <div className="flex items-center gap-2 font-body text-sm text-navy">
            <CheckCircle2 size={16} className="shrink-0 text-navy" />
            Phone number verified
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-navy/10 bg-white p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy/60">Work Preferences</h3>
          <button type="button" onClick={onEditPreferences} className="flex items-center gap-1.5 font-body text-xs font-semibold text-orange hover:underline">
            <Pencil size={12} /> Edit
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Languages Known</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {allLanguages.map((lang) => (
                <span key={lang} className="rounded-full bg-mint/30 px-2.5 py-0.5 font-body text-xs font-semibold text-navy">
                  {lang}
                </span>
              ))}
            </div>
          </div>
          <Row
            icon={<CheckCircle2 size={16} />}
            label="Willing to Work on School Trips"
            value={preferences.willingForSchoolTrips ? "Yes" : "No"}
          />
        </div>
      </div>

      <Button type="button" variant="accent" size="lg" className="w-full" onClick={onComplete}>
        Complete Registration
      </Button>
    </div>
  );
}
