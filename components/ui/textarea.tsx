import { TextareaHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
}

/** Mirrors components/ui/input.tsx's exact label/error/border conventions
 *  — there was no multi-line field anywhere in this app yet (every
 *  existing form uses single-line Input), so this is a genuinely new,
 *  reusable primitive rather than a duplicate of something that exists. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, className, id, rows = 3, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
          {label}
        </label>
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          aria-invalid={error ? true : undefined}
          className={cn(
            "w-full resize-y rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 font-body text-text-dark placeholder:text-text-grey/60 focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10",
            error && "border-destructive/40 focus:border-destructive focus:ring-destructive/10",
            className
          )}
          {...props}
        />
        {error ? (
          <p role="alert" className="font-body text-xs text-destructive">{error}</p>
        ) : (
          hint && <p className="font-body text-xs text-text-grey">{hint}</p>
        )}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
