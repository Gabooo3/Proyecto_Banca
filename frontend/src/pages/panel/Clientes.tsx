import { useMemo, useState, type FormEvent } from 'react';
import { mensajeError, usuariosApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import type { Rol, Usuario, UsuarioInput } from '../../types';
import { formatoFecha, formatoRut, rutValido } from '../../utils';

const VACIO: UsuarioInput = { rut: '', nombre: '', email: '', password: '', rol: 'CLIENTE', activo: true };

export default function Clientes() {
  const { usuario: yo } = useAuth();
  const { data: usuarios, cargando, error, recargar } = useFetch<Usuario[]>(() => usuariosApi.listar(), []);
  const [form, setForm] = useState<UsuarioInput>(VACIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [errorForm, setErrorForm] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [filtroRol, setFiltroRol] = useState<'' | Rol>('');
  const [busqueda, setBusqueda] = useState('');

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter((u) =>
      (!filtroRol || u.rol === filtroRol) &&
      (!q || u.nombre.toLowerCase().includes(q) || u.rut.includes(q) || u.email.includes(q)));
  }, [usuarios, filtroRol, busqueda]);

  function editar(u: Usuario) {
    setEditandoId(u.id);
    setForm({ rut: u.rut, nombre: u.nombre, email: u.email, password: '', rol: u.rol, activo: u.activo });
    setErrorForm('');
    setAviso('');
  }

  function limpiar() {
    setEditandoId(null);
    setForm(VACIO);
    setErrorForm('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const password = form.password?.trim() ?? '';
    if (!rutValido(form.rut)) return setErrorForm('El RUT no es válido.');
    if (form.nombre.trim().length < 3) return setErrorForm('Ingresa el nombre completo.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setErrorForm('Ingresa un email válido.');
    if (!editandoId && password.length < 8) return setErrorForm('La clave debe tener al menos 8 caracteres.');
    if (editandoId && password && password.length < 8) return setErrorForm('La nueva clave debe tener al menos 8 caracteres.');
    // Al editar, si la clave queda vacia no se envia y el backend mantiene la actual
    const payload: UsuarioInput = { ...form, password: password || undefined };
    setGuardando(true);
    setErrorForm('');
    try {
      if (editandoId) {
        await usuariosApi.actualizar(editandoId, payload);
        setAviso(`Usuario ${form.nombre} actualizado.`);
      } else {
        await usuariosApi.crear(payload);
        setAviso(`Usuario ${form.nombre} creado. Ahora puedes abrirle productos en Cuentas.`);
      }
      limpiar();
      await recargar();
    } catch (err) {
      setErrorForm(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(u: Usuario) {
    if (!confirm(`¿Eliminar a ${u.nombre}? Esta acción no se puede deshacer.`)) return;
    try {
      await usuariosApi.eliminar(u.id);
      if (editandoId === u.id) limpiar();
      setAviso(`Usuario ${u.nombre} eliminado.`);
      await recargar();
    } catch (err) {
      alert(mensajeError(err));
    }
  }

  const esYo = editandoId === yo?.id;

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Clientes y usuarios</h1>
          <p>Mantenedor de clientes y ejecutivos del banco.</p>
        </div>
      </div>
      {aviso && <div className="alert alert-success py-2">{aviso}</div>}

      <div className="bq-grid-form">
        <form className="bq-dash-panel bq-form" onSubmit={handleSubmit} noValidate>
          <div className="bq-dash-panel-header"><h2>{editandoId ? 'Editar usuario' : 'Nuevo usuario'}</h2></div>
          <div className="bq-panel-body bq-campos">
            <div className="mb-3">
              <label className="form-label" htmlFor="rut">RUT</label>
              <input id="rut" className="form-control" maxLength={12} placeholder="12.345.678-9" value={form.rut}
                     onChange={(e) => setForm({ ...form, rut: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="nombre">Nombre completo</label>
              <input id="nombre" className="form-control" maxLength={80} value={form.nombre}
                     onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" type="email" className="form-control" maxLength={120} value={form.email}
                     onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="clave">{editandoId ? 'Nueva clave (vacío = no cambiar)' : 'Clave'}</label>
              <input id="clave" type="password" className="form-control" maxLength={72} autoComplete="new-password"
                     value={form.password ?? ''} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="rol">Rol</label>
              <select id="rol" className="form-select" value={form.rol} disabled={esYo}
                      onChange={(e) => setForm({ ...form, rol: e.target.value as Rol })}>
                <option value="CLIENTE">Cliente</option>
                <option value="EJECUTIVO">Ejecutivo</option>
              </select>
            </div>
            <div className="form-check form-switch mb-3">
              <input id="activo" type="checkbox" className="form-check-input" checked={form.activo} disabled={esYo}
                     onChange={(e) => setForm({ ...form, activo: e.target.checked })} />
              <label className="form-check-label" htmlFor="activo">Usuario activo (puede iniciar sesión)</label>
            </div>
            {esYo && <p className="small text-secondary">No puedes cambiar tu propio rol ni bloquearte.</p>}
            {errorForm && <div className="alert alert-danger py-2">{errorForm}</div>}
            <div className="d-flex gap-2">
              <button className="btn btn-primary" disabled={guardando}>{editandoId ? 'Guardar cambios' : 'Crear usuario'}</button>
              {editandoId && <button type="button" className="btn btn-outline-secondary" onClick={limpiar}>Cancelar</button>}
            </div>
          </div>
        </form>

        <div className="bq-dash-panel">
          <div className="bq-dash-panel-header">
            <h2>Usuarios ({filtrados.length})</h2>
            <div className="bq-filtros">
              <input className="form-control form-control-sm" placeholder="Buscar por nombre, RUT o email"
                     value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              <select className="form-select form-select-sm" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value as '' | Rol)}>
                <option value="">Todos los roles</option>
                <option value="CLIENTE">Clientes</option>
                <option value="EJECUTIVO">Ejecutivos</option>
              </select>
            </div>
          </div>
          {error && <div className="alert alert-danger m-3">{error}</div>}
          {cargando && <p className="bq-vacio">Cargando...</p>}
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><th>RUT</th><th>Nombre</th><th>Rol</th><th>Estado</th><th>Alta</th><th className="text-end">Acciones</th></tr></thead>
              <tbody>
                {filtrados.map((u) => (
                  <tr key={u.id}>
                    <td className="text-nowrap">{formatoRut(u.rut)}</td>
                    <td>{u.nombre}{u.id === yo?.id && ' (tú)'}<div className="small text-secondary">{u.email}</div></td>
                    <td><span className={u.rol === 'EJECUTIVO' ? 'badge text-bg-primary' : 'badge text-bg-info'}>{u.rol === 'EJECUTIVO' ? 'Ejecutivo' : 'Cliente'}</span></td>
                    <td><span className={u.activo ? 'badge text-bg-success' : 'badge text-bg-secondary'}>{u.activo ? 'Activo' : 'Bloqueado'}</span></td>
                    <td className="small">{formatoFecha(u.creadoEn)}</td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => editar(u)}>Editar</button>
                      <button type="button" className="btn btn-sm btn-outline-danger" disabled={u.id === yo?.id} onClick={() => eliminar(u)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
                {!cargando && filtrados.length === 0 && <tr><td colSpan={6} className="bq-vacio">Sin resultados.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
