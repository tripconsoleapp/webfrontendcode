"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, File as FileIcon, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  RequirementSlot,
  VerificationRequirementRecord,
  REVIEW_STATUS_LABEL,
  REVIEW_STATUS_BADGE_CLASS,
  formatFileSize,
} from "@/lib/coordinator-verification-mock";

const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const ACCEPTED_MIME = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function validateFile(file: File): string | undefined {
  const dot = file.name.lastIndexOf(".");
  const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
  if (!ACCEPTED_EXTENSIONS.includes(ext)) return "Only PDF, JPG, JPEG, and PNG files are supported.";
  if (file.type && !ACCEPTED_MIME.includes(file.type)) return "Only PDF, JPG, JPEG, and PNG files are supported.";
  if (file.size === 0) return "This file appears to be empty.";
  if (file.size > MAX_SIZE_BYTES) return "File must be 5 MB or smaller.";
  return undefined;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface FileRequirementCardProps {
  slot: RequirementSlot;
  record: VerificationRequirementRecord | undefined;
  onSubmit: (file: { fileName: string; fileType: string; fileSizeBytes: number; expiryDate?: string }) => void;
}

/**
 * Adapted from components/operator/verification/document-upload-card.tsx
 * (same file-picker / confirm-before-submit / status-badge UX) with one
 * addition: when `slot.requiresExpiry` is set (the two Level-2 documents),
 * an expiry date field is required and validated to be in the future
 * before submission is allowed (Task 3: "Validate that the expiry date is
 * in the future"). This is the ONLY place a real browser `File` object
 * exists in this feature — only its name/type/size are ever read off it.
 */
export function FileRequirementCard({ slot, record, onSubmit }: FileRequirementCardProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [expiryDate, setExpiryDate] = useState("");
  const [expiryError, setExpiryError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const status = record?.status ?? "not_submitted";
  const showUploadUi = status === "not_submitted" || status === "rejected";
  const expired = Boolean(record?.expiryDate && record.expiryDate < todayIso());

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const error = validateFile(file);
    if (error) {
      setFileError(error);
      setSelectedFile(null);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  }

  function handleRemove() {
    setSelectedFile(null);
    setFileError(null);
  }

  function handleSubmitClick() {
    if (slot.requiresExpiry) {
      if (!expiryDate) {
        setExpiryError("Expiry date is required.");
        return;
      }
      if (expiryDate <= todayIso()) {
        setExpiryError("Expiry date must be in the future.");
        return;
      }
    }
    setExpiryError(null);
    setConfirming(true);
  }

  function handleConfirmSubmit() {
    if (!selectedFile) return;
    onSubmit({
      fileName: selectedFile.name,
      fileType: selectedFile.type,
      fileSizeBytes: selectedFile.size,
      expiryDate: slot.requiresExpiry ? expiryDate : undefined,
    });
    setSelectedFile(null);
    setExpiryDate("");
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

      {expired && status === "approved" && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-soft px-4 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
          <p className="font-body text-sm text-destructive">
            This document expired on {record?.expiryDate}. It no longer satisfies Level 2 — submit a valid replacement.
          </p>
        </div>
      )}

      {!showUploadUi && record && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-navy/[0.03] px-4 py-3">
          <FileIcon size={18} className="shrink-0 text-navy/50" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-body text-sm font-medium text-navy">{record.fileName}</p>
            <p className="mt-0.5 font-body text-xs text-text-grey">
              {record.fileSizeBytes !== undefined && `${formatFileSize(record.fileSizeBytes)} · `}Submitted {record.submittedAt}
              {record.expiryDate && ` · Expires ${record.expiryDate}`}
            </p>
          </div>
          {status === "approved" && !expired && <CheckCircle2 size={18} className="shrink-0 text-navy" />}
        </div>
      )}

      {showUploadUi && (
        <div className="mt-4 flex flex-col gap-3">
          <input ref={inputRef} type="file" accept={ACCEPTED_EXTENSIONS.join(",")} onChange={handleFileChange} className="hidden" />

          {!selectedFile ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-navy/15 py-5 font-body text-sm font-medium text-navy/70 transition-colors hover:border-navy/30 hover:bg-navy/[0.02]"
            >
              <Upload size={16} />
              {status === "rejected" ? "Choose Replacement File" : "Choose File"}
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-navy/10 bg-navy/[0.02] px-4 py-3">
              <FileIcon size={18} className="shrink-0 text-navy/50" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-body text-sm font-medium text-navy">{selectedFile.name}</p>
                <p className="mt-0.5 font-body text-xs text-text-grey">{formatFileSize(selectedFile.size)}</p>
              </div>
              <button type="button" onClick={handleRemove} aria-label="Remove selected file" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
                <X size={15} />
              </button>
            </div>
          )}

          {fileError && (
            <p role="alert" className="font-body text-xs text-destructive">
              {fileError}
            </p>
          )}

          {slot.requiresExpiry && selectedFile && (
            <Input
              label="Expiry Date"
              type="date"
              value={expiryDate}
              onChange={(e) => {
                setExpiryDate(e.target.value);
                setExpiryError(null);
              }}
              error={expiryError ?? undefined}
              hint="Must be a future date."
            />
          )}

          <p className="font-body text-xs text-text-grey">
            PDF, JPG, JPEG, or PNG &middot; up to 5 MB. Processed locally for this demo only — nothing is uploaded to a server
            or sent to any authority.
          </p>

          {selectedFile && !fileError && (
            <Button type="button" variant="accent" size="sm" onClick={handleSubmitClick}>
              {status === "rejected" ? "Resubmit Document" : "Submit Document"}
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title="Submit this document?"
        description="This saves the file's name, type, and size for this demo only — the file itself is never uploaded to a server or sent to any authority. An admin review is simulated for demo purposes."
        confirmLabel="Submit"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
