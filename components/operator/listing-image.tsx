import Image from "next/image";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/cn";

/** Task 5: "image or suitable placeholder" — a draft listing (never
 *  submitted) realistically has no photo yet, so this is a real, expected
 *  state to design for, not an edge case. */
export function ListingImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  if (!src) {
    return (
      <div className={cn("flex shrink-0 items-center justify-center rounded-xl bg-navy/5 text-navy/40", className)}>
        <Building2 size={20} />
      </div>
    );
  }
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-xl", className)}>
      <Image src={src} alt={alt} fill sizes="80px" className="object-cover" />
    </div>
  );
}
