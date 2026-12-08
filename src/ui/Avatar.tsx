import { brandFor, brandForAccount, type Brand } from './brands';

export type AvatarSize = 'sm' | 'md' | 'lg';

const SIZE: Record<AvatarSize, string> = { sm: 'size-8', md: 'size-10', lg: 'size-14' };

interface AvatarProps {
  /** Dimensione del cerchio (predefinita: media). */
  size?: AvatarSize;
  /** Testo da cui prendere l'iniziale. */
  label: string;
  /** Colore (esadecimale #rrggbb) dell'iniziale; lo sfondo è lo stesso colore, molto tenue. */
  color: string;
}

/** Cerchio con l'iniziale, per elenchi di movimenti e di asset. Decorativo: il testo è accanto. */
export function Avatar({ label, color, size = 'md' }: AvatarProps) {
  const initial = (label.trim().charAt(0) || '?').toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`grid ${SIZE[size]} shrink-0 place-items-center rounded-full text-sm font-bold`}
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

/** Cerchio con il logo (o la sigla) di un marchio già riconosciuto. */
export function BrandBadge({ brand, size = 'md' }: { brand: Brand; size?: AvatarSize }) {
  const box = `grid ${SIZE[size]} shrink-0 place-items-center rounded-full`;
  // Logo a colori: su fondo bianco, così si legge anche il nero e il bianco dei marchi.
  if (brand.image && brand.fill) {
    return (
      <span aria-hidden="true" className={`${box} overflow-hidden`}>
        <img src={brand.image} alt="" className="size-full object-cover" />
      </span>
    );
  }
  if (brand.image) {
    return (
      <span aria-hidden="true" className={`${box} overflow-hidden bg-white p-1.5`}>
        <img src={brand.image} alt="" className="size-full object-contain" />
      </span>
    );
  }
  // Marchi chiari: simbolo scuro sul loro colore; gli altri simbolo bianco.
  const glyph = luminance(brand.color) > 0.7 ? '#111827' : '#ffffff';
  return (
    <span
      aria-hidden="true"
      className={`${box} text-sm font-bold`}
      style={{ backgroundColor: brand.color, color: glyph }}
    >
      {brand.icon ? (
        <svg
          viewBox="0 0 24 24"
          className={size === 'lg' ? 'size-8' : 'size-5'}
          fill="currentColor"
        >
          <path d={brand.icon.path} />
        </svg>
      ) : (
        brand.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}

/**
 * Come `Avatar`, ma se la descrizione è di un'azienda nota (Facebook, Google, Netflix…) mostra il
 * suo logo nei colori del marchio; senza logo disponibile, la sigla su fondo del colore del marchio.
 * Tutto locale: nessuna richiesta di rete. Le altre descrizioni restano con l'iniziale.
 */
export function MerchantAvatar({ label, color, size = 'md' }: AvatarProps) {
  const brand = brandFor(label);
  return brand ? (
    <BrandBadge brand={brand} size={size} />
  ) : (
    <Avatar label={label} color={color} size={size} />
  );
}

/** Logo del conto (Revolut, Fineco, Trade Republic…); per un conto sconosciuto, l'iniziale. */
export function AccountAvatar({
  account,
  color,
  size = 'md',
}: {
  account: { name: string; institution?: string | null };
  color: string;
  size?: AvatarSize;
}) {
  const brand = brandForAccount(account);
  return brand ? (
    <BrandBadge brand={brand} size={size} />
  ) : (
    <Avatar label={account.name} color={color} size={size} />
  );
}
