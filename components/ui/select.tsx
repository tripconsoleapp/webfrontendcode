import { SelectHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: string;
  error?: string;
}

/** Mirrors components/ui/input.tsx's exact label/error/border conventions
 *  for a native `<select>` — every select-like control elsewhere in this
 *  app (KSRTC station pickers, the Operator business-type cards) is
 *  either a plain unstyled `<select>` or a card-selection pattern, never
 *  this label+error shape, so this is new rather than a duplicate. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, className, id, children, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
          {label}
        </label>
        <select
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          className={cn(
            "w-full rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 font-body text-text-dark focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10",
            error && "border-destructive/40 focus:border-destructive focus:ring-destructive/10",
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error ? (
          <p role="alert" className="font-body text-xs text-destructive">{error}</p>
        ) : (
          hint && <p className="font-body text-xs text-text-grey">{hint}</p>
        )}
      </div>
    );
  }
);
Select.displayName = "Select";
