"use client";

import { FormEvent, useRef, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  IncidentCategory,
  IncidentRecord,
  INCIDENT_CATEGORIES,
  INCIDENT_TITLE_MAX_LENGTH,
  INCIDENT_DESCRIPTION_MAX_LENGTH,
  submitIncident,
} from "@/lib/coordinator-incidents-mock";

interface ReportIncidentDialogProps {
  assignmentId: string;
  tripTitle: string;
  onClose: () => void;
  onSubmitted: (incident: IncidentRecord) => void;
}

interface FormErrors {
  category?: string;
  title?: string;
  description?: string;
}

/**
 * Task 4: the form only ever asks for category/title/description — the
 * associated trip is taken from `assignmentId`/`tripTitle` (passed in by
 * the caller, which only ever renders this for the trip currently open in
 * TripDetailDialog) and shown read-only, never a field the Coordinator
 * types into; the submission timestamp is generated inside
 * lib/coordinator-incidents-mock.ts#submitIncident, not collected here
 * either.
 *
 * Task 9's "prevent accidental duplicate submissions from repeated
 * clicks" is handled by `submitLockRef` below, a ref rather than state:
 * several synchronous clicks in the same event-loop tick (e.g. a fast
 * double-click, or a stuck/rapid-fire input device) all run before React
 * ever commits a `setSubmitting(true)` state update, so a `submitting`
 * state flag alone is NOT enough to block the second call — it would
 * still read as `false` in every one of those calls. A ref's value
 * changes immediately, synchronously, on the very first call, so every
 * subsequent call in the same tick (or any later one, since this dialog
 * never resets the ref) sees it and bails out before calling
 * `submitIncident`. `submitting` state is kept alongside it purely to
 * drive the button's disabled/label UI.
 */
export function ReportIncidentDialog({ assignmentId, tripTitle, onClose, onSubmitted }: ReportIncidentDialogProps) {
  const [category, setCategory] = useState<IncidentCategory | "">("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!category) next.category = "Select an incident category.";
    if (!title.trim()) next.title = "Incident title is required.";
    else if (title.trim().length > INCIDENT_TITLE_MAX_LENGTH) next.title = `Keep the title under ${INCIDENT_TITLE_MAX_LENGTH} characters.`;
    if (!description.trim()) next.description = "Incident description is required.";
    else if (description.trim().length > INCIDENT_DESCRIPTION_MAX_LENGTH)
      next.description = `Keep the description under ${INCIDENT_DESCRIPTION_MAX_LENGTH} characters.`;
    return next;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitLockRef.current) return;
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0 || !category) return;

    submitLockRef.current = true;
    setSubmitting(true);
    const { incident } = submitIncident({ assignmentId, tripTitle, category, title, description });
    if (!incident) {
      // Defensive — the lib layer re-validates independently and could in
      // principle refuse even after this form's own checks passed.
      setErrors({ title: "Something about this report couldn't be saved. Please check the fields and try again." });
      submitLockRef.current = false;
      setSubmitting(false);
      return;
    }
    onSubmitted(incident);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Report an incident" className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-navy">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange">
              <AlertTriangle size={16} />
            </span>
            Report Incident
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-navy/[0.03] px-3.5 py-2.5">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Associated Trip</p>
          <p className="mt-0.5 font-body text-sm text-navy">{tripTitle}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
          <Select
            label="Incident Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as IncidentCategory)}
            error={errors.category}
          >
            <option value="" disabled>
              Select a category
            </option>
            {INCIDENT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>

          <Input
            label="Incident Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={INCIDENT_TITLE_MAX_LENGTH}
            placeholder="e.g. Bus arrived 40 minutes late"
            error={errors.title}
            hint={errors.title ? undefined : `${title.length}/${INCIDENT_TITLE_MAX_LENGTH} characters`}
          />

          <Textarea
            label="Incident Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={INCIDENT_DESCRIPTION_MAX_LENGTH}
            rows={4}
            placeholder="Describe what happened, including anything relevant for follow-up."
            error={errors.description}
            hint={errors.description ? undefined : `${description.length}/${INCIDENT_DESCRIPTION_MAX_LENGTH} characters`}
          />

          <p className="font-body text-xs text-text-grey">
            This demo records the incident in your browser session only. No real Admin notification, email, or SMS is sent.
          </p>

          <div className="mt-1 flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" className="flex-1" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Report"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
