import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { mensajeError } from '../api';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { rutValido } from '../utils';

const MOSTRAR_DEMO = import.meta.env.VITE_MOSTRAR_DEMO !== 'false';

export default function Login() {
  const { usuario, iniciarSesion } = useAuth();
  const location = useLocation();
  const desde = (location.state as { desde?: string } | null)?.desde;

  const [rut, setRut] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Una sola regla de redireccion: el ejecutivo siempre va a su panel
  // y el cliente vuelve a la opcion que eligio antes de iniciar sesion.
  if (usuario) return <Navigate to={usuario.rol === 'EJECUTIVO' ? '/panel' : desde ?? '/panel'} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!rutValido(rut)) return setError('El RUT ingresado no es válido.');
    if (!clave) return setError('Ingresa tu clave.');
    setEnviando(true);
    setError('');
    try {
      await iniciarSesion(rut, clave);
    } catch (err) {
      setError(mensajeError(err));
      setEnviando(false);
    }
  }

  function usarDemo(r: string, c: string) {
    setRut(r);
    setClave(c);
    setError('');
  }

  return (
    <div className="bq-auth-page">
      <main className="bq-login-card">
        <div className="bq-login-header">
          <Logo />
          <h1>Banca en línea</h1>
          <p>{desde ? 'Inicia sesión para continuar.' : 'Ingresa con tu RUT y tu clave.'}</p>
        </div>

        <form className="bq-login-body bq-form" onSubmit={handleSubmit} noValidate>
          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

          <div className="mb-3">
            <label htmlFor="rut" className="form-label">RUT</label>
            <input id="rut" className="form-control" value={rut} maxLength={12} autoComplete="username" autoFocus
                   placeholder="12.345.678-9" onChange={(e) => setRut(e.target.value)} />
          </div>

          <div className="mb-4">
            <label htmlFor="clave" className="form-label">Clave</label>
            <input id="clave" type="password" className="form-control" value={clave} maxLength={72}
                   autoComplete="current-password" placeholder="Ingresa tu clave"
                   onChange={(e) => setClave(e.target.value)} />
          </div>

          <button type="submit" className="bq-btn-block" disabled={enviando}>
            {enviando ? 'Ingresando...' : 'Ingresar'}
          </button>

          {MOSTRAR_DEMO && (
            <div className="bq-login-test">
              <strong>Cuentas de prueba</strong> (clic para completar):<br />
              <button type="button" onClick={() => usarDemo('11111111-1', 'Ejecutivo123')}>11111111-1 / Ejecutivo123</button> ejecutivo<br />
              <button type="button" onClick={() => usarDemo('22222222-2', 'Cliente123')}>22222222-2 / Cliente123</button> cliente
            </div>
          )}

          <div className="bq-login-links">
            <Link to="/">Volver al inicio</Link>
            <Link to="/registro">Hazte cliente</Link>
          </div>
        </form>
      </main>
    </div>
  );
}
