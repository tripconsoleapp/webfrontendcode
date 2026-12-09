"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { OperatorListing } from "@/lib/operator-listings-mock";

interface ListingActionsMenuProps {
  listing: OperatorListing;
  onView: (listing: OperatorListing) => void;
  onEdit: (listing: OperatorListing) => void;
  onDelete: (listing: OperatorListing) => void;
}

/**
 * Phase 2 (Operator Business Console redesign) — a quick-action menu
 * replacing the row of always-visible icon buttons. Only ever offers the
 * three actions that already exist (View, Edit, and Delete for a draft
 * only) — no duplicate/archive/other action that has no backing
 * functionality is ever rendered.
 */
export function ListingActionsMenu({ listing, onView, onEdit, onDelete }: ListingActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function run(action: () => void) {
    action();
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Actions for ${listing.name}`}
        aria-expanded={open}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 transition-colors hover:bg-navy/5 hover:text-navy",
          open && "bg-navy/5 text-navy"
        )}
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-10 w-40 overflow-hidden rounded-xl border border-navy/10 bg-white py-1 shadow-lg">
          <button
            type="button"
            onClick={() => run(() => onView(listing))}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-body text-sm text-navy hover:bg-navy/5"
          >
            <Eye size={14} /> View details
          </button>
          <button
            type="button"
            onClick={() => run(() => onEdit(listing))}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-body text-sm text-navy hover:bg-navy/5"
          >
            <Pencil size={14} /> Edit listing
          </button>
          {listing.status === "draft" && (
            <button
              type="button"
              onClick={() => run(() => onDelete(listing))}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-body text-sm text-destructive hover:bg-destructive-soft"
            >
              <Trash2 size={14} /> Delete draft
            </button>
          )}
        </div>
      )}
    </div>
  );
}
