import { useMemo, useState } from 'react';
import { cuentasApi, mensajeError, transaccionesApi } from '../../api';
import TablaMovimientos from '../../components/TablaMovimientos';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import type { Cuenta, Transaccion } from '../../types';
import { formatoMonto } from '../../utils';

export default function Movimientos() {
  const { esEjecutivo } = useAuth();
  const { data: movimientos, cargando, error, recargar } = useFetch<Transaccion[]>(
    esEjecutivo ? transaccionesApi.listar : transaccionesApi.mias, []);
  const { data: misCuentas } = useFetch<Cuenta[]>(esEjecutivo ? async () => [] : cuentasApi.mias, []);

  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [aviso, setAviso] = useState('');

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return movimientos.filter((t) =>
      (!tipo || t.tipo === tipo) &&
      (!estado || t.estado === estado) &&
      (!q || [t.cuentaOrigen, t.cuentaDestino, t.titularOrigen, t.titularDestino, t.descripcion]
        .some((v) => v?.toLowerCase().includes(q))));
  }, [movimientos, tipo, estado, busqueda]);

  async function reversar(t: Transaccion) {
    if (!confirm(`¿Reversar la operación N° ${t.id} por ${formatoMonto(t.monto)}?`)) return;
    try {
      await transaccionesApi.reversar(t.id);
      setAviso(`Operación N° ${t.id} reversada.`);
      await recargar();
    } catch (err) {
      alert(mensajeError(err));
    }
  }

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>{esEjecutivo ? 'Transacciones del banco' : 'Mis movimientos'}</h1>
          <p>{esEjecutivo ? 'Historial completo. Desde aquí puedes reversar (anular) operaciones.' : 'Historial de abonos y cargos de tus cuentas.'}</p>
        </div>
      </div>
      {aviso && <div className="alert alert-success py-2">{aviso}</div>}
      <div className="bq-dash-panel">
        <div className="bq-dash-panel-header">
          <h2>{filtrados.length} movimientos</h2>
          <div className="bq-filtros">
            <input className="form-control form-control-sm" placeholder="Buscar cuenta, nombre o mensaje"
                   value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            <select className="form-select form-select-sm" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="">Todos los tipos</option>
              <option value="TRANSFERENCIA">Transferencias</option>
              <option value="DEPOSITO">Depósitos</option>
              <option value="RETIRO">Retiros</option>
            </select>
            <select className="form-select form-select-sm" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="">Todos los estados</option>
              <option value="COMPLETADA">Completadas</option>
              <option value="REVERSADA">Reversadas</option>
            </select>
          </div>
        </div>
        {error && <div className="alert alert-danger m-3">{error}</div>}
        {cargando ? <p className="bq-vacio">Cargando...</p> : (
          <TablaMovimientos movimientos={filtrados}
                            misCuentas={esEjecutivo ? undefined : misCuentas.map((c) => c.numero)}
                            onReversar={esEjecutivo ? reversar : undefined} />
        )}
      </div>
    </>
  );
}
