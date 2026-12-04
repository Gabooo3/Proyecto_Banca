import { useMemo, useState, type FormEvent } from 'react';
import { cuentasApi, mensajeError, usuariosApi } from '../../api';
import ProductoCard from '../../components/ProductoCard';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import type { Cuenta, TipoCuenta, Usuario } from '../../types';
import { formatoFecha, formatoMonto, formatoRut, TIPOS_CUENTA } from '../../utils';

export default function Cuentas() {
  const { esEjecutivo } = useAuth();
  return esEjecutivo ? <MantenedorCuentas /> : <MisCuentas />;
}

function MisCuentas() {
  const { data: cuentas, cargando, error } = useFetch<Cuenta[]>(cuentasApi.mias, []);
  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Mis cuentas</h1>
          <p>Productos que tienes contratados en Banquito.</p>
        </div>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {cargando ? <p>Cargando...</p> : (
        <div className="bq-productos">{cuentas.map((c) => <ProductoCard key={c.id} cuenta={c} />)}</div>
      )}
      <div className="bq-dash-panel">
        <div className="bq-dash-panel-header"><h2>Detalle</h2></div>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr><th>N° de cuenta</th><th>Producto</th><th className="text-end">Saldo</th><th className="text-end">Cupo</th><th>Apertura</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {cuentas.map((c) => (
                <tr key={c.id}>
                  <td className="font-monospace text-nowrap">{c.numero}</td>
                  <td>{c.tipoDescripcion}</td>
                  <td className="text-end">{c.operable ? formatoMonto(c.saldo) : '-'}</td>
                  <td className="text-end">{c.cupo > 0 ? formatoMonto(c.cupo) : '-'}</td>
                  <td>{formatoFecha(c.creadaEn)}</td>
                  <td><EstadoCuenta activa={c.activa} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

const EstadoCuenta = ({ activa }: { activa: boolean }) => (
  <span className={activa ? 'badge text-bg-success' : 'badge text-bg-secondary'}>{activa ? 'Activa' : 'Bloqueada'}</span>
);

interface FormCuenta {
  titularId: string;
  tipo: TipoCuenta;
  saldoInicial: string;
  cupo: string;
  activa: boolean;
}

const VACIO: FormCuenta = { titularId: '', tipo: 'CUENTA_VISTA', saldoInicial: '0', cupo: '0', activa: true };

function MantenedorCuentas() {
  const { data: cuentas, cargando, error, recargar } = useFetch<Cuenta[]>(cuentasApi.listar, []);
  const { data: clientes } = useFetch<Usuario[]>(() => usuariosApi.listar('CLIENTE'), []);
  const [form, setForm] = useState<FormCuenta>(VACIO);
  const [editando, setEditando] = useState<Cuenta | null>(null);
  const [errorForm, setErrorForm] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return cuentas.filter((c) =>
      (!filtroTipo || c.tipo === filtroTipo) &&
      (!q || c.numero.includes(q) || c.titularNombre.toLowerCase().includes(q) || c.titularRut.includes(q)));
  }, [cuentas, busqueda, filtroTipo]);

  const tipoElegido = TIPOS_CUENTA.find((t) => t.valor === form.tipo);

  function editar(c: Cuenta) {
    setEditando(c);
    setForm({ titularId: String(c.titularId), tipo: c.tipo, saldoInicial: String(c.saldo), cupo: String(c.cupo), activa: c.activa });
    setErrorForm('');
    setAviso('');
  }

  function limpiar() {
    setEditando(null);
    setForm(VACIO);
    setErrorForm('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cupo = Number(form.cupo);
    const saldo = Number(form.saldoInicial);
    if (!editando && !form.titularId) return setErrorForm('Selecciona el cliente titular.');
    if (!Number.isInteger(cupo) || cupo < 0) return setErrorForm('El cupo debe ser un número entero mayor o igual a 0.');
    if (!editando && (!Number.isInteger(saldo) || saldo < 0)) return setErrorForm('El saldo inicial debe ser un número entero mayor o igual a 0.');
    setGuardando(true);
    setErrorForm('');
    try {
      if (editando) {
        await cuentasApi.actualizar(editando.id, { tipo: form.tipo, cupo, activa: form.activa });
        setAviso(`Cuenta ${editando.numero} actualizada.`);
      } else {
        const nueva = await cuentasApi.crear({
          titularId: Number(form.titularId), tipo: form.tipo, saldoInicial: tipoElegido?.operable ? saldo : 0, cupo,
        });
        setAviso(`Cuenta ${nueva.numero} creada para ${nueva.titularNombre}.`);
      }
      limpiar();
      await recargar();
    } catch (err) {
      setErrorForm(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(c: Cuenta) {
    if (!confirm(`¿Eliminar la cuenta ${c.numero} de ${c.titularNombre}?`)) return;
    try {
      await cuentasApi.eliminar(c.id);
      if (editando?.id === c.id) limpiar();
      setAviso(`Cuenta ${c.numero} eliminada.`);
      await recargar();
    } catch (err) {
      alert(mensajeError(err));
    }
  }

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Mantenedor de cuentas</h1>
          <p>Apertura, edición y bloqueo de productos de los clientes.</p>
        </div>
      </div>
      {aviso && <div className="alert alert-success py-2">{aviso}</div>}

      <div className="bq-grid-form">
        <form className="bq-dash-panel bq-form" onSubmit={handleSubmit} noValidate>
          <div className="bq-dash-panel-header"><h2>{editando ? `Editar ${editando.numero}` : 'Nueva cuenta'}</h2></div>
          <div className="bq-panel-body bq-campos">
            <div className="mb-3">
              <label className="form-label" htmlFor="titular">Cliente titular</label>
              <select id="titular" className="form-select" value={form.titularId} disabled={!!editando}
                      onChange={(e) => setForm({ ...form, titularId: e.target.value })}>
                <option value="">Selecciona un cliente</option>
                {clientes.map((u) => <option key={u.id} value={u.id}>{u.nombre} ({formatoRut(u.rut)})</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="tipo">Producto</label>
              <select id="tipo" className="form-select" value={form.tipo}
                      onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoCuenta })}>
                {TIPOS_CUENTA.map((t) => <option key={t.valor} value={t.valor}>{t.texto}</option>)}
              </select>
            </div>
            {!editando && tipoElegido?.operable && (
              <div className="mb-3">
                <label className="form-label" htmlFor="saldo">Saldo inicial</label>
                <input id="saldo" type="number" min={0} step={1} className="form-control" value={form.saldoInicial}
                       onChange={(e) => setForm({ ...form, saldoInicial: e.target.value })} />
              </div>
            )}
            {editando && (
              <p className="small text-secondary">
                Saldo actual: {formatoMonto(editando.saldo)}. El saldo solo cambia con depósitos, retiros y transferencias.
              </p>
            )}
            <div className="mb-3">
              <label className="form-label" htmlFor="cupo">{tipoElegido?.operable ? 'Línea de crédito asociada' : 'Cupo'}</label>
              <input id="cupo" type="number" min={0} step={1} className="form-control" value={form.cupo}
                     onChange={(e) => setForm({ ...form, cupo: e.target.value })} />
            </div>
            {editando && (
              <div className="form-check form-switch mb-3">
                <input id="activa" type="checkbox" className="form-check-input" checked={form.activa}
                       onChange={(e) => setForm({ ...form, activa: e.target.checked })} />
                <label className="form-check-label" htmlFor="activa">Cuenta activa</label>
              </div>
            )}
            {errorForm && <div className="alert alert-danger py-2">{errorForm}</div>}
            <div className="d-flex gap-2">
              <button className="btn btn-primary" disabled={guardando}>{editando ? 'Guardar cambios' : 'Abrir cuenta'}</button>
              {editando && <button type="button" className="btn btn-outline-secondary" onClick={limpiar}>Cancelar</button>}
            </div>
          </div>
        </form>

        <div className="bq-dash-panel">
          <div className="bq-dash-panel-header">
            <h2>Cuentas ({filtradas.length})</h2>
            <div className="bq-filtros">
              <input className="form-control form-control-sm" placeholder="Buscar por número, titular o RUT"
                     value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              <select className="form-select form-select-sm" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
                <option value="">Todos los productos</option>
                {TIPOS_CUENTA.map((t) => <option key={t.valor} value={t.valor}>{t.texto}</option>)}
              </select>
            </div>
          </div>
          {error && <div className="alert alert-danger m-3">{error}</div>}
          {cargando && <p className="bq-vacio">Cargando...</p>}
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr><th>N° cuenta</th><th>Titular</th><th>Producto</th><th className="text-end">Saldo</th><th className="text-end">Cupo</th><th>Estado</th><th className="text-end">Acciones</th></tr>
              </thead>
              <tbody>
                {filtradas.map((c) => (
                  <tr key={c.id}>
                    <td className="font-monospace text-nowrap">{c.numero}</td>
                    <td>{c.titularNombre}<div className="small text-secondary text-nowrap">{formatoRut(c.titularRut)}</div></td>
                    <td>{c.tipoDescripcion}</td>
                    <td className="text-end">{c.operable ? formatoMonto(c.saldo) : '-'}</td>
                    <td className="text-end">{c.cupo > 0 ? formatoMonto(c.cupo) : '-'}</td>
                    <td><EstadoCuenta activa={c.activa} /></td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => editar(c)}>Editar</button>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => eliminar(c)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
                {!cargando && filtradas.length === 0 && <tr><td colSpan={7} className="bq-vacio">Sin resultados.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
