import { useState, type FormEvent } from 'react';
import { cuentasApi, mensajeError, transaccionesApi } from '../../api';
import { useFetch } from '../../hooks/useFetch';
import type { Cuenta, Transaccion } from '../../types';
import { formatoFecha, formatoMonto } from '../../utils';

type Operacion = 'deposito' | 'retiro';

export default function Operaciones() {
  const { data: cuentas, recargar } = useFetch<Cuenta[]>(cuentasApi.listar, []);
  const operables = cuentas.filter((c) => c.operable);

  const [operacion, setOperacion] = useState<Operacion>('deposito');
  const [numero, setNumero] = useState('');
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState<Transaccion | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cuenta = operables.find((c) => c.numero === numero.trim());

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const m = Number(monto);
    setError('');
    setResultado(null);
    if (!cuenta) return setError('Selecciona una cuenta válida de la lista.');
    if (!Number.isInteger(m) || m <= 0) return setError('Ingresa un monto válido, sin decimales.');
    if (operacion === 'retiro' && m > cuenta.saldo) return setError(`Saldo insuficiente. Disponible: ${formatoMonto(cuenta.saldo)}.`);
    const etiqueta = operacion === 'deposito' ? 'depósito' : 'retiro';
    if (!confirm(`¿Confirmar ${etiqueta} de ${formatoMonto(m)} en la cuenta ${cuenta.numero} de ${cuenta.titularNombre}?`)) return;
    setEnviando(true);
    try {
      const fn = operacion === 'deposito' ? transaccionesApi.depositar : transaccionesApi.retirar;
      setResultado(await fn(cuenta.numero, m, descripcion.trim()));
      setMonto('');
      setDescripcion('');
      await recargar();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  function cambiar(op: Operacion) {
    setOperacion(op);
    setError('');
    setResultado(null);
  }

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Operaciones de caja</h1>
          <p>Depósitos y retiros realizados en ventanilla.</p>
        </div>
      </div>
      <div className="bq-grid-form">
        <div className="bq-dash-panel">
          <div className="bq-panel-body bq-form">
            <div className="bq-tabs">
              <button type="button" className={operacion === 'deposito' ? 'activo' : ''} onClick={() => cambiar('deposito')}>Depósito</button>
              <button type="button" className={operacion === 'retiro' ? 'activo' : ''} onClick={() => cambiar('retiro')}>Retiro</button>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label" htmlFor="cuenta">Cuenta</label>
                <input id="cuenta" className="form-control font-monospace" list="lista-cuentas" placeholder="0000-0000-0000"
                       value={numero} onChange={(e) => setNumero(e.target.value)} />
                <datalist id="lista-cuentas">
                  {operables.map((c) => <option key={c.id} value={c.numero}>{c.titularNombre} - {c.tipoDescripcion}</option>)}
                </datalist>
                {cuenta && (
                  <div className="form-text">
                    {cuenta.titularNombre} · {cuenta.tipoDescripcion} · Saldo {formatoMonto(cuenta.saldo)}
                    {!cuenta.activa && <strong className="text-danger"> · Bloqueada</strong>}
                  </div>
                )}
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="monto">Monto</label>
                <input id="monto" type="number" min={1} step={1} className="form-control" value={monto}
                       onChange={(e) => setMonto(e.target.value)} />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="desc">Glosa (opcional)</label>
                <input id="desc" className="form-control" maxLength={140} value={descripcion}
                       onChange={(e) => setDescripcion(e.target.value)} />
              </div>
              {error && <div className="alert alert-danger py-2">{error}</div>}
              <button className="btn btn-primary" disabled={enviando}>
                {enviando ? 'Procesando...' : operacion === 'deposito' ? 'Registrar depósito' : 'Registrar retiro'}
              </button>
            </form>
            {resultado && (
              <div className="bq-comprobante mt-4">
                <h3>Operación N° {resultado.id} registrada</h3>
                <dl className="bq-resumen-lista">
                  <dt>Fecha</dt><dd>{formatoFecha(resultado.fecha)}</dd>
                  <dt>Cuenta</dt><dd>{resultado.cuentaDestino ?? resultado.cuentaOrigen}</dd>
                  <dt>Monto</dt><dd>{formatoMonto(resultado.monto)}</dd>
                </dl>
              </div>
            )}
          </div>
        </div>
        <div className="bq-dash-panel">
          <div className="bq-dash-panel-header"><h2>Cuentas operables</h2></div>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><th>N° cuenta</th><th>Titular</th><th>Producto</th><th className="text-end">Saldo</th><th /></tr></thead>
              <tbody>
                {operables.map((c) => (
                  <tr key={c.id}>
                    <td className="font-monospace text-nowrap">{c.numero}</td>
                    <td>{c.titularNombre}</td>
                    <td>{c.tipoDescripcion}{!c.activa && <span className="badge text-bg-secondary ms-2">Bloqueada</span>}</td>
                    <td className="text-end">{formatoMonto(c.saldo)}</td>
                    <td className="text-end">
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setNumero(c.numero)}>Usar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
