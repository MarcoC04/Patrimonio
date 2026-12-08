interface AddButtonProps {
  /** Cosa aggiunge ("Nuovo movimento"): è l'unico nome del pulsante, che mostra solo un più. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/** Pulsante circolare con il più, per aggiungere un elemento: accanto al titolo della sezione. */
export function AddButton({ label, onClick, disabled = false }: AddButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent shadow-lg shadow-accent/20 transition-colors hover:bg-accent-hover disabled:opacity-50"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}
