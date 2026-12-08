import { Link } from 'react-router';
import { secondaryButtonClass } from './styles';
import { strings } from './strings';

/** Pulsante "Importa un estratto conto" per i riquadri senza dati. */
export function ImportLink() {
  return (
    <Link to="/importa" className={`${secondaryButtonClass} no-underline`}>
      {strings.overview.importCta}
    </Link>
  );
}
