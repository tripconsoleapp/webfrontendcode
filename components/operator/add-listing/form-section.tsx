import { ReactNode } from "react";

/** Groups related fields into a labeled card — Task 10 explicitly asks
 *  not to dump every field into one overwhelming block. Used by all three
 *  category forms (Basic Information / Details / Pricing / Images) so
 *  they stay visually consistent without three separate implementations. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5 sm:p-6">
      <h3 className="font-heading text-base font-semibold text-navy">{title}</h3>
      {description && <p className="mt-1 font-body text-sm text-text-grey">{description}</p>}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}

/** A field that should span both columns of the section's grid on wider
 *  screens (descriptions, address lines, additional-charges notes). */
export function FormFieldFull({ children }: { children: ReactNode }) {
  return <div className="sm:col-span-2">{children}</div>;
}
