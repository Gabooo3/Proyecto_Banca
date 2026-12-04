import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Rol } from '../types';

/**
 * Protege rutas en el front. Es experiencia de usuario, no seguridad:
 * la seguridad real esta en Spring Security, que valida el token y el rol en cada endpoint.
 */
export default function ProtectedRoute({ children, rol }: { children: ReactNode; rol?: Rol }) {
  const { usuario } = useAuth();
  const location = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (rol && usuario.rol !== rol) return <Navigate to="/panel" replace />;
  return <>{children}</>;
}
