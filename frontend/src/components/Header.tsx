import { startTransition, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

const claseLink = ({ isActive }: { isActive: boolean }) => (isActive ? 'bq-nav-link active' : 'bq-nav-link');

/**
 * Barra superior fija. Los links de Cuentas, Transferencias y Credito llevan al panel:
 * si no hay sesion, ProtectedRoute redirige primero al login y luego vuelve a la opcion elegida.
 */
export default function Header() {
  const { usuario, esEjecutivo, cerrarSesion } = useAuth();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const enPanel = pathname.startsWith('/panel');

  // Ambos cambios van en la misma transicion: asi ProtectedRoute no alcanza a
  // redirigir al login antes de que la navegacion al inicio se aplique.
  function salir() {
    startTransition(() => {
      cerrarSesion();
      navigate('/');
    });
  }

  return (
    <header className="bq-header">
      <div className="container">
        <div className="bq-header-inner">
          <Logo />

          <button className="bq-menu-toggle" type="button" onClick={() => setMenuAbierto(!menuAbierto)}>
            Menú
          </button>

          <nav className={menuAbierto ? 'bq-nav abierto' : 'bq-nav'} onClick={() => setMenuAbierto(false)}>
            <NavLink to="/" end className={claseLink}>Inicio</NavLink>
            <NavLink to="/panel/cuentas" className={claseLink}>Cuentas</NavLink>
            <NavLink to="/panel/transferir" className={claseLink}>Transferencias</NavLink>
            <NavLink to="/panel/credito" className={claseLink}>Crédito</NavLink>
            <Link to={{ pathname: '/', hash: '#beneficios' }} className="bq-nav-link">Beneficios</Link>
          </nav>

          <div className="bq-header-actions">
            {usuario ? (
              <>
                <div className="bq-header-usuario">
                  <strong>{usuario.nombre}</strong>
                  <span>{esEjecutivo ? 'Ejecutivo' : 'Cliente'}</span>
                </div>
                {!enPanel && <Link to="/panel" className="bq-btn-outline">Mi panel</Link>}
                <button type="button" className="bq-btn-login" onClick={salir}>Cerrar sesión</button>
              </>
            ) : (
              <Link to="/login" className="bq-btn-login">Iniciar sesión</Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
