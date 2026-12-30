import { cn } from "@/lib/cn";
import type { LucideIcon } from "lucide-react";

interface FallbackVisualProps {
  icon: LucideIcon;
  tintBg: string;
  tintFg: string;
  className?: string;
}

/** Intentional stand-in for a missing photo — a tinted block with a 40px
 *  icon, never a broken-image icon or empty grey box. */
export function FallbackVisual({ icon: Icon, tintBg, tintFg, className }: FallbackVisualProps) {
  return (
    <div className={cn("flex items-center justify-center", tintBg, className)}>
      <Icon size={40} className={tintFg} strokeWidth={1.5} />
    </div>
  );
}
