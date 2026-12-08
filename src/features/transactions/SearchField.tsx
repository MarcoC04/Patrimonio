import { ActionIcon } from '../../ui/icons';
import { inputClass } from '../../ui/styles';
import { strings } from '../../ui/strings';

const t = strings.transactions.search;

/** Campo di ricerca dei movimenti, con il pulsante per cancellare il testo. */
export function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative mb-4">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted"
      >
        <ActionIcon name="search" />
      </span>
      <input
        type="search"
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={t.label}
        placeholder={t.placeholder}
        autoComplete="off"
        className={`${inputClass} pl-10 pr-11`}
      />
      {value !== '' && (
        <button
          type="button"
          aria-label={t.clear}
          title={t.clear}
          onClick={() => onChange('')}
          className="absolute inset-y-0 right-0 grid size-11 place-items-center text-muted hover:text-fg"
        >
          <ActionIcon name="close" />
        </button>
      )}
    </div>
  );
}
