import type { Cuenta } from '../types';
import { formatoMonto } from '../utils';

export default function ProductoCard({ cuenta }: { cuenta: Cuenta }) {
  const clase = !cuenta.activa ? 'bq-producto bloqueada' : cuenta.operable ? 'bq-producto' : 'bq-producto credito';
  return (
    <div className={clase}>
      <p className="bq-producto-tipo">{cuenta.tipoDescripcion}{!cuenta.activa && ' · Bloqueada'}</p>
      <p className="bq-producto-numero">N° {cuenta.numero}</p>
      <p className="bq-producto-label">{cuenta.operable ? 'Saldo disponible' : 'Cupo disponible'}</p>
      <p className="bq-producto-saldo">{formatoMonto(cuenta.operable ? cuenta.saldo : cuenta.cupo)}</p>
      {cuenta.operable && cuenta.cupo > 0 && (
        <p className="bq-producto-label mt-1">Línea asociada: {formatoMonto(cuenta.cupo)}</p>
      )}
    </div>
  );
}
