import { brandFor } from './brands';

interface AvatarProps {
  /** Testo da cui prendere l'iniziale. */
  label: string;
  /** Colore (esadecimale #rrggbb) dell'iniziale; lo sfondo è lo stesso colore, molto tenue. */
  color: string;
}

/** Cerchio con l'iniziale, per elenchi di movimenti e di asset. Decorativo: il testo è accanto. */
export function Avatar({ label, color }: AvatarProps) {
  const initial = (label.trim().charAt(0) || '?').toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold"
      style={{ color, backgroundColor: `${color}26` }}
    >
      {initial}
    </span>
  );
}

/** Luminanza percepita 0..1 di un colore #rrggbb. */
function luminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Come `Avatar`, ma se la descrizione è di un'azienda nota (Facebook, Google, Netflix…) mostra il
 * suo logo nei colori del marchio; senza logo disponibile, la sigla su fondo del colore del marchio.
 * Tutto locale: nessuna richiesta di rete. Le altre descrizioni restano con l'iniziale.
 */
export function MerchantAvatar({ label, color }: AvatarProps) {
  const brand = brandFor(label);
  if (!brand) return <Avatar label={label} color={color} />;
  // Logo a colori: su fondo bianco, così si legge anche il nero e il bianco dei marchi.
  if (brand.image) {
    return (
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1.5"
      >
        <img src={brand.image} alt="" className="size-full object-contain" />
      </span>
    );
  }
  // Marchi quasi neri o quasi bianchi: sfondo neutro per non sparire sul tema scuro.
  const light = luminance(brand.color) > 0.7;
  const background = brand.color;
  const glyph = light ? '#111827' : '#ffffff';
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold"
      style={{ backgroundColor: background, color: glyph }}
    >
      {brand.icon ? (
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
          <path d={brand.icon.path} />
        </svg>
      ) : (
        brand.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}
