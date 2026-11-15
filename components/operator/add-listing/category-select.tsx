import { Bus, Building2, UtensilsCrossed } from "lucide-react";
import { BusinessType } from "@/lib/operator-onboarding";

const CATEGORIES: { id: BusinessType; label: string; description: string; icon: typeof Bus }[] = [
  { id: "vehicle_provider", label: "Vehicle", description: "List a bus, mini bus, traveller, or car for group transport.", icon: Bus },
  { id: "hotel", label: "Hotel", description: "List rooms and group accommodation for organizers to book.", icon: Building2 },
  { id: "restaurant", label: "Restaurant", description: "List your restaurant for group meals and catering.", icon: UtensilsCrossed },
];

export function CategorySelect({ onSelect }: { onSelect: (category: BusinessType) => void }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-2xl font-bold text-navy">What are you listing?</h2>
        <p className="mt-1 font-body text-sm text-text-grey">Choose a category to start — you can change it before submitting.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {CATEGORIES.map(({ id, label, description, icon: Icon }) => (
          <div key={id} className="flex flex-col items-start gap-3 rounded-2xl border border-navy/10 bg-white p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint/30 text-navy">
              <Icon size={22} />
            </span>
            <div>
              <h3 className="font-heading text-lg font-semibold text-navy">{label}</h3>
              <p className="mt-1 font-body text-sm text-text-grey">{description}</p>
            </div>
            <button
              type="button"
              onClick={() => onSelect(id)}
              className="mt-auto w-full rounded-full bg-orange px-5 py-2.5 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90"
            >
              Select {label}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
