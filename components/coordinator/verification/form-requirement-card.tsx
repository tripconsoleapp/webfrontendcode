"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RequirementSlot, VerificationRequirementRecord, REVIEW_STATUS_LABEL, REVIEW_STATUS_BADGE_CLASS } from "@/lib/coordinator-verification-mock";

export interface FormField {
  key: string;
  label: string;
  placeholder?: string;
  inputMode?: "text" | "tel" | "numeric";
  validate: (value: string) => string | undefined;
}

interface FormRequirementCardProps {
  slot: RequirementSlot;
  record: VerificationRequirementRecord | undefined;
  fields: FormField[];
  /** No parameters by design — see lib/coordinator-verification-mock.ts's
   *  header comment. Whatever the Coordinator typed lives only in this
   *  component's local state and is discarded the instant this fires. */
  onSubmit: () => void;
}

/**
 * The form-based counterpart to FileRequirementCard, for the two Level-1
 * requirements that are information, not documents (Emergency Contact,
 * Bank/UPI details). Values are validated here but NEVER leave this
 * component — not to a parent callback, not to lib/coordinator-verification-mock.ts,
 * not to sessionStorage. Only a fixed, non-identifying confirmation
 * ("Details provided") is ever persisted, by the lib layer itself.
 */
export function FormRequirementCard({ slot, record, fields, onSubmit }: FormRequirementCardProps) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, ""])));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [confirming, setConfirming] = useState(false);

  const status = record?.status ?? "not_submitted";
  const showFormUi = status === "not_submitted" || status === "rejected";

  function update(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleSubmitClick(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string | undefined> = {};
    for (const field of fields) {
      nextErrors[field.key] = field.validate(values[field.key] ?? "");
    }
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setConfirming(true);
  }

  function handleConfirm() {
    onSubmit();
    // Clear local state immediately — nothing typed here should linger in
    // memory any longer than necessary once it's been "submitted".
    setValues(Object.fromEntries(fields.map((f) => [f.key, ""])));
    setConfirming(false);
  }

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-heading text-base font-semibold text-navy">{slot.name}</h4>
          <p className="mt-1 font-body text-sm text-text-grey">{slot.description}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${REVIEW_STATUS_BADGE_CLASS[status]}`}>
          {REVIEW_STATUS_LABEL[status]}
        </span>
      </div>

      {status === "rejected" && record?.rejectionReason && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-soft px-4 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-destructive">Rejection Reason</p>
            <p className="mt-1 font-body text-sm text-destructive">{record.rejectionReason}</p>
          </div>
        </div>
      )}

      {!showFormUi && record && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-navy/[0.03] px-4 py-3">
          {status === "approved" && <CheckCircle2 size={18} className="shrink-0 text-navy" />}
          <p className="font-body text-sm text-navy">{record.formSummary ?? "Details provided (demo only — not stored)."}</p>
        </div>
      )}

      {showFormUi && (
        <form onSubmit={handleSubmitClick} noValidate className="mt-4 flex flex-col gap-4">
          {fields.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              placeholder={field.placeholder}
              inputMode={field.inputMode}
              value={values[field.key] ?? ""}
              onChange={(e) => update(field.key, e.target.value)}
              error={errors[field.key]}
            />
          ))}
          <p className="font-body text-xs text-text-grey">
            Processed locally for this demo only. These details are validated here but not stored — only a confirmation that
            they were provided is kept.
          </p>
          <Button type="submit" variant="accent" size="sm" className="self-start">
            {status === "rejected" ? "Resubmit Details" : "Submit Details"}
          </Button>
        </form>
      )}

      <ConfirmDialog
        open={confirming}
        title="Submit these details?"
        description="This demo only keeps a confirmation that you provided this information — the actual values you entered are never saved."
        confirmLabel="Submit"
        onConfirm={handleConfirm}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
