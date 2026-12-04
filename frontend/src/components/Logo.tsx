import { useState } from 'react';
import { Link } from 'react-router-dom';

/** Si existe /img/logo-banquito.png se usa; si no, se muestra el isotipo con la "B". */
export default function Logo() {
  const [sinImagen, setSinImagen] = useState(false);
  return (
    <Link to="/" className="bq-logo">
      {sinImagen ? (
        <span className="bq-logo-placeholder">B</span>
      ) : (
        <img src="/img/logo-banquito.png" alt="" onError={() => setSinImagen(true)} />
      )}
      <span>Banquito</span>
    </Link>
  );
}
