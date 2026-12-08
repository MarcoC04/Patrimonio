/**
 * Scelta tra poche opzioni affiancate (una sola attiva). L'opzione scelta è anche segnata da
 * `aria-pressed` e dal testo in grassetto, non solo dal colore.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className = '',
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex rounded-full border border-control bg-surface-2 p-1 ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`min-h-9 flex-1 whitespace-nowrap rounded-full px-4 text-sm transition-colors ${
              active ? 'bg-accent/20 font-semibold text-fg' : 'text-muted hover:text-fg'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
