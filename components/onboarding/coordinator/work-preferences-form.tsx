"use client";

import { useState } from "react";
import { GraduationCap, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RoleCard } from "@/components/onboarding/role-card";
import { LANGUAGE_OPTIONS, CoordinatorWorkPreferences } from "@/lib/coordinator-onboarding";

interface WorkPreferencesFormProps {
  initial: CoordinatorWorkPreferences;
  onContinue: (prefs: CoordinatorWorkPreferences) => void;
}

/** Languages use the same pill-toggle pattern already established for
 *  multi-select in this app (e.g. Operator Add Listing's facilities
 *  checkboxes) rather than a new control. "Other" is its own pill that,
 *  once active, reveals a free-text field — satisfying "allow other
 *  languages if the existing design supports it" without inventing a
 *  second kind of multi-select. School trips is a plain Yes/No pair of
 *  RoleCards (reused from role-selector.tsx) rather than a checkbox, so
 *  the choice reads as an explicit decision, never a default. */
export function WorkPreferencesForm({ initial, onContinue }: WorkPreferencesFormProps) {
  const [languages, setLanguages] = useState<string[]>(initial.languages);
  const [otherEnabled, setOtherEnabled] = useState(Boolean(initial.otherLanguage?.trim()));
  const [otherLanguage, setOtherLanguage] = useState(initial.otherLanguage ?? "");
  const [schoolTrips, setSchoolTrips] = useState<boolean | null>(initial.willingForSchoolTrips);
  const [languageError, setLanguageError] = useState<string | undefined>();
  const [schoolTripsError, setSchoolTripsError] = useState<string | undefined>();

  function toggleLanguage(lang: string) {
    setLanguages((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]));
    setLanguageError(undefined);
  }

  function toggleOther() {
    setOtherEnabled((prev) => {
      if (prev) setOtherLanguage("");
      return !prev;
    });
    setLanguageError(undefined);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedOther = otherEnabled ? otherLanguage.trim() : "";
    const hasAnyLanguage = languages.length > 0 || trimmedOther.length > 0;

    const nextLanguageError = hasAnyLanguage ? undefined : "Select at least one language.";
    const nextSchoolTripsError = schoolTrips === null ? "Let us know if you're willing to work on school trips." : undefined;
    setLanguageError(nextLanguageError);
    setSchoolTripsError(nextSchoolTripsError);
    if (nextLanguageError || nextSchoolTripsError) return;

    onContinue({ languages, otherLanguage: trimmedOther || undefined, willingForSchoolTrips: schoolTrips });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          Your work preferences
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          This helps us match you with the right assignments later.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Languages Known</span>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((lang) => {
            const active = languages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() => toggleLanguage(lang)}
                className={`rounded-full border px-4 py-2 font-body text-sm font-medium transition-colors ${
                  active ? "border-orange bg-orange/10 text-orange" : "border-navy/15 text-navy/70 hover:bg-navy/5"
                }`}
              >
                {lang}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={otherEnabled}
            onClick={toggleOther}
            className={`rounded-full border px-4 py-2 font-body text-sm font-medium transition-colors ${
              otherEnabled ? "border-orange bg-orange/10 text-orange" : "border-navy/15 text-navy/70 hover:bg-navy/5"
            }`}
          >
            Other
          </button>
        </div>
        {otherEnabled && (
          <div className="mt-1 flex items-center gap-2">
            <Input
              label="Other Language"
              placeholder="Name the other language"
              value={otherLanguage}
              onChange={(e) => {
                setOtherLanguage(e.target.value);
                setLanguageError(undefined);
              }}
            />
            <button
              type="button"
              onClick={toggleOther}
              aria-label="Remove other language"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy"
            >
              <X size={16} />
            </button>
          </div>
        )}
        {languageError && <p role="alert" className="font-body text-xs text-destructive">{languageError}</p>}
        <p className="font-body text-xs text-text-grey">Select all that apply.</p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
          Willing to work on school trips?
        </span>
        <div className="flex flex-col gap-2">
          <RoleCard
            icon={<GraduationCap size={18} />}
            title="Yes"
            description="I'm open to being assigned to school and institutional trips."
            selected={schoolTrips === true}
            onSelect={() => {
              setSchoolTrips(true);
              setSchoolTripsError(undefined);
            }}
          />
          <RoleCard
            icon={<GraduationCap size={18} />}
            title="No"
            description="I'd prefer not to be assigned to school and institutional trips."
            selected={schoolTrips === false}
            onSelect={() => {
              setSchoolTrips(false);
              setSchoolTripsError(undefined);
            }}
          />
        </div>
        {schoolTripsError && <p role="alert" className="font-body text-xs text-destructive">{schoolTripsError}</p>}
        <p className="font-body text-xs text-text-grey">
          Willingness alone doesn&rsquo;t qualify you for school-trip assignments — those are confirmed separately.
        </p>
      </div>

      <Button type="submit" variant="accent" size="lg" className="w-full">
        Continue to Review
      </Button>
    </form>
  );
}
