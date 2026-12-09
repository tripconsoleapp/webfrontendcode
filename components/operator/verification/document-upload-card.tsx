"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, File as FileIcon, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/cn";
import {
  RequiredDocumentSlot,
  VerificationDocument,
  DocumentReviewStatus,
  DOCUMENT_STATUS_LABEL,
  DOCUMENT_STATUS_BADGE_CLASS,
  formatFileSize,
} from "@/lib/operator-verification-mock";

/** One accent color per review status, carried as a left border — the same
 *  visual-differentiation pattern Phase 2 established for listing/booking
 *  status, so a document's state reads at a glance before the badge text
 *  is even parsed. */
const STATUS_ACCENT: Record<DocumentReviewStatus, string> = {
  not_submitted: "border-l-navy/15",
  submitted: "border-l-orange",
  under_review: "border-l-orange",
  approved: "border-l-mint",
  rejected: "border-l-destructive",
};

const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const ACCEPTED_MIME = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function validateFile(file: File): string | undefined {
  const dot = file.name.lastIndexOf(".");
  const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
  // A file's `type` is sometimes empty/unreliable depending on OS and
  // browser, so a recognized extension alone is accepted; `type` is only
  // used to REJECT a file whose extension and reported type disagree.
  if (!ACCEPTED_EXTENSIONS.includes(ext)) return "Only PDF, JPG, JPEG, and PNG files are supported.";
  if (file.type && !ACCEPTED_MIME.includes(file.type)) return "Only PDF, JPG, JPEG, and PNG files are supported.";
  if (file.size === 0) return "This file appears to be empty.";
  if (file.size > MAX_SIZE_BYTES) return "File must be 5 MB or smaller.";
  return undefined;
}

interface DocumentUploadCardProps {
  slot: RequiredDocumentSlot;
  document: VerificationDocument | undefined;
  onSubmit: (file: { fileName: string; fileType: string; fileSizeBytes: number }) => void;
}

/**
 * One card per required/optional document slot. This is the ONLY place in
 * the whole Verification feature a real browser `File` object exists —
 * `selectedFile` lives purely in React state (never persisted), and the
 * moment it's confirmed, only `.name`/`.type`/`.size` are read off it and
 * handed to `onSubmit`; the File itself is discarded immediately after.
 * Nothing here reads file contents, previews them, or stores them anywhere.
 */
export function DocumentUploadCard({ slot, document, onSubmit }: DocumentUploadCardProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const status = document?.status ?? "not_submitted";
  const showUploadUi = status === "not_submitted" || status === "rejected";

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file after removal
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

  function handleConfirmSubmit() {
    if (!selectedFile) return;
    onSubmit({ fileName: selectedFile.name, fileType: selectedFile.type, fileSizeBytes: selectedFile.size });
    setSelectedFile(null);
    setConfirming(false);
  }

  return (
    <div className={cn("rounded-2xl border border-l-4 border-navy/10 bg-white p-5 sm:p-6", STATUS_ACCENT[status])}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-heading text-base font-semibold text-navy">
            {slot.name} {!slot.required && <span className="font-body text-xs font-normal text-text-grey">(Optional)</span>}
          </h4>
          <p className="mt-1 font-body text-sm text-text-grey">{slot.description}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${DOCUMENT_STATUS_BADGE_CLASS[status]}`}>
          {DOCUMENT_STATUS_LABEL[status]}
        </span>
      </div>

      {status === "rejected" && document?.rejectionReason && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-soft px-4 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-destructive">Rejection Reason</p>
            <p className="mt-1 font-body text-sm text-destructive">{document.rejectionReason}</p>
          </div>
        </div>
      )}

      {!showUploadUi && document && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-navy/[0.03] px-4 py-3">
          <FileIcon size={18} className="shrink-0 text-navy/50" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-body text-sm font-medium text-navy">{document.fileName}</p>
            <p className="mt-0.5 font-body text-xs text-text-grey">
              {formatFileSize(document.fileSizeBytes)} &middot; Submitted {document.submittedAt}
              {document.expiryDate && ` · Expires ${document.expiryDate}`}
            </p>
          </div>
          {status === "approved" && <CheckCircle2 size={18} className="shrink-0 text-navy" />}
        </div>
      )}

      {showUploadUi && (
        <div className="mt-4">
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
            <p role="alert" className="mt-2 font-body text-xs text-destructive">
              {fileError}
            </p>
          )}

          <p className="mt-2 font-body text-xs text-text-grey">
            PDF, JPG, JPEG, or PNG &middot; up to 5 MB. Processed locally for this demo only — nothing is uploaded to a server or sent to any authority.
          </p>

          {selectedFile && !fileError && (
            <Button type="button" variant="accent" size="sm" className="mt-3" onClick={() => setConfirming(true)}>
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
