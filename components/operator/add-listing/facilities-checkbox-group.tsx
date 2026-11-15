export function FacilitiesCheckboxGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  function toggle(option: string) {
    onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(option)}
              className={`rounded-full border px-3 py-1.5 font-body text-sm font-medium transition-colors ${
                active ? "border-orange bg-orange/10 text-orange" : "border-navy/15 text-navy/70 hover:bg-navy/5"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
