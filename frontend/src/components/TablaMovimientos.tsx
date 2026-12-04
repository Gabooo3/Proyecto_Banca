import type { Transaccion } from '../types';
import { etiquetaTipoTransaccion, formatoFecha, formatoMonto } from '../utils';

interface Props {
  movimientos: Transaccion[];
  /** Numeros de cuenta del cliente: permite mostrar cada monto como abono (+) o cargo (-). */
  misCuentas?: string[];
  /** Si viene, se muestra la columna de accion para reversar (vista del ejecutivo). */
  onReversar?: (t: Transaccion) => void;
  vacio?: string;
}

export default function TablaMovimientos({ movimientos, misCuentas, onReversar, vacio }: Props) {
  const columnas = onReversar ? 6 : 5;

  function signo(t: Transaccion) {
    if (!misCuentas) return 0;
    const entra = t.cuentaDestino !== null && misCuentas.includes(t.cuentaDestino);
    const sale = t.cuentaOrigen !== null && misCuentas.includes(t.cuentaOrigen);
    if (entra && !sale) return 1;
    if (sale && !entra) return -1;
    return 0;
  }

  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Operación</th>
            <th>Cuentas</th>
            <th className="text-end">Monto</th>
            <th>Estado</th>
            {onReversar && <th className="text-end">Acción</th>}
          </tr>
        </thead>
        <tbody>
          {movimientos.length === 0 && (
            <tr><td colSpan={columnas} className="bq-vacio">{vacio ?? 'No hay movimientos.'}</td></tr>
          )}
          {movimientos.map((t) => {
            const s = signo(t);
            const reversada = t.estado === 'REVERSADA';
            return (
              <tr key={t.id}>
                <td className="small">{formatoFecha(t.fecha)}</td>
                <td>
                  {etiquetaTipoTransaccion[t.tipo]}
                  <div className="small text-secondary">N° {t.id}{t.descripcion && ` · ${t.descripcion}`}</div>
                </td>
                <td className="small">
                  {t.cuentaOrigen && (
                    <div>
                      <span className="text-secondary">De </span>
                      <span className="font-monospace text-nowrap">{t.cuentaOrigen}</span> {t.titularOrigen}
                    </div>
                  )}
                  {t.cuentaDestino && (
                    <div>
                      <span className="text-secondary">A </span>
                      <span className="font-monospace text-nowrap">{t.cuentaDestino}</span> {t.titularDestino}
                    </div>
                  )}
                </td>
                <td className={`text-end text-nowrap ${s > 0 ? 'bq-monto-pos' : s < 0 ? 'bq-monto-neg' : ''} ${reversada ? 'bq-tachado' : ''}`}>
                  {s > 0 ? '+ ' : s < 0 ? '- ' : ''}{formatoMonto(t.monto)}
                </td>
                <td>
                  <span className={reversada ? 'badge text-bg-danger' : 'badge text-bg-success'}>
                    {reversada ? 'Reversada' : 'Completada'}
                  </span>
                  {reversada && t.reversadaPor && <div className="small text-secondary">por {t.reversadaPor}</div>}
                </td>
                {onReversar && (
                  <td className="text-end">
                    {reversada ? '-' : (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onReversar(t)}>
                        Reversar
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
