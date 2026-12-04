import { Link } from 'react-router-dom';
import { cuentasApi, mensajeError, resumenApi, transaccionesApi } from '../../api';
import ProductoCard from '../../components/ProductoCard';
import TablaMovimientos from '../../components/TablaMovimientos';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import type { Cuenta, Resumen, Transaccion } from '../../types';
import { formatoMonto } from '../../utils';

export default function Dashboard() {
  const { usuario, esEjecutivo } = useAuth();
  return (
    <>
      <div className="bq-dash-greeting">
        <h1>Hola, {usuario?.nombre.split(' ')[0]}</h1>
        <p>{esEjecutivo ? 'Panel de administración del banco.' : 'Este es el resumen de tus productos y movimientos.'}</p>
      </div>
      <div className="bq-dash-banner" style={{ backgroundImage: "url('/img/banner-promo.jpg')" }} />
      {esEjecutivo ? <DashboardEjecutivo /> : <DashboardCliente />}
    </>
  );
}

function DashboardEjecutivo() {
  const { data: resumen, error } = useFetch<Resumen | null>(resumenApi.obtener, null);
  const { data: movimientos, recargar } = useFetch<Transaccion[]>(transaccionesApi.listar, []);

  async function reversar(t: Transaccion) {
    if (!confirm(`¿Reversar la transacción por ${formatoMonto(t.monto)}? El dinero vuelve a su origen.`)) return;
    try {
      await transaccionesApi.reversar(t.id);
      await recargar();
    } catch (err) {
      alert(mensajeError(err));
    }
  }

  return (
    <>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="bq-dash-cards cuatro">
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Saldo consolidado</p>
          <p className="bq-dash-card-value">{resumen ? formatoMonto(resumen.saldoTotal) : '-'}</p>
          <p className="bq-dash-card-note">en cuentas activas</p>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Clientes</p>
          <p className="bq-dash-card-value">{resumen?.totalClientes ?? '-'}</p>
          <p className="bq-dash-card-note">{resumen?.totalCuentas ?? '-'} productos contratados</p>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Cuentas bloqueadas</p>
          <p className="bq-dash-card-value">{resumen?.cuentasBloqueadas ?? '-'}</p>
          <p className="bq-dash-card-note">requieren revisión</p>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Movimientos de hoy</p>
          <p className="bq-dash-card-value">{resumen?.movimientosHoy ?? '-'}</p>
          <p className="bq-dash-card-note">operaciones registradas</p>
        </div>
      </div>

      <div className="bq-dash-cards">
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Clientes</p>
          <p className="bq-dash-card-note">Crea, edita o bloquea usuarios del banco.</p>
          <Link to="/panel/clientes" className="bq-dash-card-action">Ir a clientes</Link>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Cuentas</p>
          <p className="bq-dash-card-note">Abre productos, ajusta cupos y bloquea cuentas.</p>
          <Link to="/panel/cuentas" className="bq-dash-card-action">Ir a cuentas</Link>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Operaciones de caja</p>
          <p className="bq-dash-card-note">Registra depósitos y retiros en ventanilla.</p>
          <Link to="/panel/operaciones" className="bq-dash-card-action">Ir a operaciones</Link>
        </div>
      </div>

      <div className="bq-dash-panel">
        <div className="bq-dash-panel-header">
          <h2>Últimas 5 transacciones</h2>
          <Link to="/panel/movimientos">Ver todas</Link>
        </div>
        <TablaMovimientos movimientos={movimientos.slice(0, 5)} onReversar={reversar} />
      </div>
    </>
  );
}

function DashboardCliente() {
  const { data: cuentas, error } = useFetch<Cuenta[]>(cuentasApi.mias, []);
  const { data: movimientos } = useFetch<Transaccion[]>(transaccionesApi.mias, []);
  const operables = cuentas.filter((c) => c.operable && c.activa);
  const saldoTotal = operables.reduce((s, c) => s + c.saldo, 0);

  return (
    <>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="bq-dash-cards">
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Mi saldo total</p>
          <p className="bq-dash-card-value">{formatoMonto(saldoTotal)}</p>
          <p className="bq-dash-card-note">en {operables.length} cuentas activas</p>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Transferir</p>
          <p className="bq-dash-card-note">Envía dinero a otra cuenta Banquito en segundos.</p>
          <Link to="/panel/transferir" className="bq-dash-card-action">Nueva transferencia</Link>
        </div>
        <div className="bq-dash-card">
          <p className="bq-dash-card-label">Mis movimientos</p>
          <p className="bq-dash-card-note">Consulta el historial completo de operaciones.</p>
          <Link to="/panel/movimientos" className="bq-dash-card-action">Ver historial</Link>
        </div>
      </div>

      <div className="bq-dash-panel">
        <div className="bq-dash-panel-header">
          <h2>Mis productos</h2>
          <Link to="/panel/cuentas">Ver detalle</Link>
        </div>
        <div className="bq-panel-body">
          <div className="bq-productos">
            {cuentas.map((c) => <ProductoCard key={c.id} cuenta={c} />)}
          </div>
        </div>
      </div>

      <div className="bq-dash-panel">
        <div className="bq-dash-panel-header">
          <h2>Últimos movimientos</h2>
          <Link to="/panel/movimientos">Ver todos</Link>
        </div>
        <TablaMovimientos movimientos={movimientos.slice(0, 5)} misCuentas={cuentas.map((c) => c.numero)}
                          vacio="Aún no tienes movimientos." />
      </div>
    </>
  );
}
