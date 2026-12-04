import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, setNoAutorizadoHandler, tokenStorage } from '../api';
import type { AuthResponse, Usuario } from '../types';
import { leerStorage } from '../utils';

const USUARIO_KEY = 'banquito_usuario';

interface AuthValue {
  usuario: Usuario | null;
  esEjecutivo: boolean;
  iniciarSesion: (rut: string, password: string) => Promise<Usuario>;
  registrarse: (datos: { rut: string; nombre: string; email: string; password: string }) => Promise<Usuario>;
  cerrarSesion: () => void;
}

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() =>
    tokenStorage.get() ? leerStorage<Usuario | null>(USUARIO_KEY, null) : null,
  );

  const cerrarSesion = useCallback(() => {
    tokenStorage.clear();
    localStorage.removeItem(USUARIO_KEY);
    setUsuario(null);
  }, []);

  function guardarSesion({ token, usuario }: AuthResponse) {
    tokenStorage.set(token);
    localStorage.setItem(USUARIO_KEY, JSON.stringify(usuario));
    setUsuario(usuario);
    return usuario;
  }

  // Al abrir la app se confirma el usuario con el backend: si alguien edito localStorage
  // para cambiarse el rol, aqui se corrige (y el backend igual lo rechazaria).
  useEffect(() => {
    setNoAutorizadoHandler(cerrarSesion);
    if (tokenStorage.get()) {
      authApi
        .me()
        .then((u) => {
          setUsuario(u);
          localStorage.setItem(USUARIO_KEY, JSON.stringify(u));
        })
        .catch(cerrarSesion);
    }
    return () => setNoAutorizadoHandler(null);
  }, [cerrarSesion]);

  const iniciarSesion = async (rut: string, password: string) => guardarSesion(await authApi.login(rut, password));
  const registrarse = async (datos: { rut: string; nombre: string; email: string; password: string }) =>
    guardarSesion(await authApi.registro(datos));

  return (
    <AuthContext.Provider
      value={{ usuario, esEjecutivo: usuario?.rol === 'EJECUTIVO', iniciarSesion, registrarse, cerrarSesion }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
