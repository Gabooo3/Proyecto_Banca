import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { cuentasApi, mensajeError, transaccionesApi } from '../../api';
import { useFetch } from '../../hooks/useFetch';
import type { Cuenta, CuentaDestino, Transaccion } from '../../types';
import { formatoFecha, formatoMonto } from '../../utils';

type Paso = 'datos' | 'confirmar' | 'listo';

export default function Transferir() {
  const { data: cuentas, recargar } = useFetch<Cuenta[]>(cuentasApi.mias, []);
  const origenes = cuentas.filter((c) => c.operable && c.activa);

  const [paso, setPaso] = useState<Paso>('datos');
  const [origenId, setOrigenId] = useState('');
  const [numeroDestino, setNumeroDestino] = useState('');
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [destino, setDestino] = useState<CuentaDestino | null>(null);
  const [comprobante, setComprobante] = useState<Transaccion | null>(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const origen = origenes.find((c) => String(c.id) === origenId);
  const montoNum = Number(monto);

  async function revisar(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!origen) return setError('Selecciona la cuenta de origen.');
    if (!/^\d{4}-\d{4}-\d{4}$/.test(numeroDestino.trim())) return setError('El número de destino debe tener el formato 0000-0000-0000.');
    if (numeroDestino.trim() === origen.numero) return setError('La cuenta de destino no puede ser la misma de origen.');
    if (!Number.isInteger(montoNum) || montoNum <= 0) return setError('Ingresa un monto válido, sin decimales.');
    if (montoNum > origen.saldo) return setError(`Saldo insuficiente. Disponible: ${formatoMonto(origen.saldo)}.`);
    if (montoNum > 5_000_000) return setError('El monto máximo por transferencia es $5.000.000.');
    setEnviando(true);
    try {
      setDestino(await cuentasApi.destino(numeroDestino.trim()));
      setPaso('confirmar');
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  async function confirmar() {
    if (!origen) return;
    setEnviando(true);
    setError('');
    try {
      setComprobante(await transaccionesApi.transferir(origen.id, numeroDestino.trim(), montoNum, descripcion.trim()));
      setPaso('listo');
      await recargar();
    } catch (err) {
      setError(mensajeError(err));
      setPaso('datos');
    } finally {
      setEnviando(false);
    }
  }

  function nueva() {
    setPaso('datos');
    setNumeroDestino('');
    setMonto('');
    setDescripcion('');
    setDestino(null);
    setComprobante(null);
  }

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Transferir</h1>
          <p>Transferencias inmediatas y sin costo entre cuentas Banquito.</p>
        </div>
      </div>

      <div className="bq-grid-form">
        <div className="bq-dash-panel">
          <div className="bq-dash-panel-header"><h2>{paso === 'listo' ? 'Comprobante' : paso === 'confirmar' ? 'Confirma los datos' : 'Datos de la transferencia'}</h2></div>
          <div className="bq-panel-body bq-form">
            {error && <div className="alert alert-danger py-2">{error}</div>}

            {paso === 'datos' && (
              <form onSubmit={revisar} noValidate>
                <div className="mb-3">
                  <label className="form-label" htmlFor="origen">Desde</label>
                  <select id="origen" className="form-select" value={origenId} onChange={(e) => setOrigenId(e.target.value)}>
                    <option value="">Selecciona una cuenta</option>
                    {origenes.map((c) => (
                      <option key={c.id} value={c.id}>{c.tipoDescripcion} {c.numero} - {formatoMonto(c.saldo)}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="destino">Cuenta de destino</label>
                  <input id="destino" className="form-control font-monospace" placeholder="0000-0000-0000" maxLength={14}
                         value={numeroDestino} onChange={(e) => setNumeroDestino(e.target.value)} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="monto">Monto</label>
                  <input id="monto" type="number" min={1} step={1} className="form-control" value={monto}
                         onChange={(e) => setMonto(e.target.value)} />
                  {origen && <div className="form-text">Disponible: {formatoMonto(origen.saldo)}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="desc">Mensaje (opcional)</label>
                  <input id="desc" className="form-control" maxLength={140} value={descripcion}
                         onChange={(e) => setDescripcion(e.target.value)} />
                </div>
                <button className="btn btn-primary" disabled={enviando}>{enviando ? 'Validando...' : 'Continuar'}</button>
              </form>
            )}

            {paso === 'confirmar' && origen && destino && (
              <>
                <dl className="bq-resumen-lista mb-4">
                  <dt>Desde</dt><dd>{origen.tipoDescripcion} {origen.numero}</dd>
                  <dt>Para</dt><dd>{destino.titularNombre} - {destino.tipoDescripcion} {destino.numero}</dd>
                  <dt>Monto</dt><dd><strong>{formatoMonto(montoNum)}</strong></dd>
                  {descripcion && (<><dt>Mensaje</dt><dd>{descripcion}</dd></>)}
                </dl>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-success" disabled={enviando} onClick={confirmar}>
                    {enviando ? 'Transfiriendo...' : 'Confirmar transferencia'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setPaso('datos')}>Volver</button>
                </div>
              </>
            )}

            {paso === 'listo' && comprobante && (
              <div className="bq-comprobante">
                <h3>Transferencia realizada</h3>
                <dl className="bq-resumen-lista mb-3">
                  <dt>N° operación</dt><dd>{comprobante.id}</dd>
                  <dt>Fecha</dt><dd>{formatoFecha(comprobante.fecha)}</dd>
                  <dt>Desde</dt><dd>{comprobante.cuentaOrigen}</dd>
                  <dt>Para</dt><dd>{destino?.titularNombre} - {comprobante.cuentaDestino}</dd>
                  <dt>Monto</dt><dd><strong>{formatoMonto(comprobante.monto)}</strong></dd>
                </dl>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-primary btn-sm" onClick={nueva}>Nueva transferencia</button>
                  <Link to="/panel/movimientos" className="btn btn-outline-secondary btn-sm">Ver movimientos</Link>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bq-dash-panel">
          <div className="bq-dash-panel-header"><h2>Mis cuentas</h2></div>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><th>Cuenta</th><th>N°</th><th className="text-end">Saldo</th></tr></thead>
              <tbody>
                {origenes.map((c) => (
                  <tr key={c.id}>
                    <td>{c.tipoDescripcion}</td>
                    <td className="font-monospace text-nowrap">{c.numero}</td>
                    <td className="text-end">{formatoMonto(c.saldo)}</td>
                  </tr>
                ))}
                {origenes.length === 0 && <tr><td colSpan={3} className="bq-vacio">No tienes cuentas habilitadas para transferir.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
