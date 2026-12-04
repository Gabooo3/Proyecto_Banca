import type {
  AuthResponse, Cuenta, CuentaCrearInput, CuentaDestino, CuentaEditarInput, Resumen, Rol,
  Transaccion, Usuario, UsuarioInput,
} from './types';

// Se lee desde .env para poder cambiarla al desplegar en AWS sin tocar el codigo.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';
const TOKEN_KEY = 'banquito_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error con el formato que devuelve el backend: { status, message, errors }. */
export class ApiError extends Error {
  status: number;
  errores?: Record<string, string>;

  constructor(status: number, message: string, errores?: Record<string, string>) {
    super(message);
    this.status = status;
    this.errores = errores;
  }
}

// El AuthContext registra aqui que hacer cuando el token expira (cerrar sesion).
let alNoAutorizado: (() => void) | null = null;
export const setNoAutorizadoHandler = (fn: (() => void) | null) => {
  alNoAutorizado = fn;
};

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStorage.get();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) alNoAutorizado?.();
    throw new ApiError(res.status, data?.message ?? `Error ${res.status}`, data?.errors);
  }
  return data as T;
}

export const authApi = {
  login: (rut: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { rut, password } }),
  registro: (datos: { rut: string; nombre: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/registro', { method: 'POST', body: datos }),
  me: () => request<Usuario>('/auth/me'),
  cambiarClave: (actual: string, nueva: string) =>
    request<void>('/auth/clave', { method: 'PUT', body: { actual, nueva } }),
};

export const usuariosApi = {
  listar: (rol?: Rol) => request<Usuario[]>(rol ? `/usuarios?rol=${rol}` : '/usuarios'),
  crear: (input: UsuarioInput) => request<Usuario>('/usuarios', { method: 'POST', body: input }),
  actualizar: (id: number, input: UsuarioInput) =>
    request<Usuario>(`/usuarios/${id}`, { method: 'PUT', body: input }),
  eliminar: (id: number) => request<void>(`/usuarios/${id}`, { method: 'DELETE' }),
};

export const cuentasApi = {
  listar: () => request<Cuenta[]>('/cuentas'),
  mias: () => request<Cuenta[]>('/cuentas/mias'),
  destino: (numero: string) => request<CuentaDestino>(`/cuentas/destino/${encodeURIComponent(numero)}`),
  crear: (input: CuentaCrearInput) => request<Cuenta>('/cuentas', { method: 'POST', body: input }),
  actualizar: (id: number, input: CuentaEditarInput) =>
    request<Cuenta>(`/cuentas/${id}`, { method: 'PUT', body: input }),
  eliminar: (id: number) => request<void>(`/cuentas/${id}`, { method: 'DELETE' }),
};

export const transaccionesApi = {
  listar: () => request<Transaccion[]>('/transacciones'),
  mias: () => request<Transaccion[]>('/transacciones/mias'),
  transferir: (cuentaOrigenId: number, numeroDestino: string, monto: number, descripcion: string) =>
    request<Transaccion>('/transacciones/transferencia', {
      method: 'POST',
      body: { cuentaOrigenId, numeroDestino, monto, descripcion },
    }),
  depositar: (numeroCuenta: string, monto: number, descripcion: string) =>
    request<Transaccion>('/transacciones/deposito', { method: 'POST', body: { numeroCuenta, monto, descripcion } }),
  retirar: (numeroCuenta: string, monto: number, descripcion: string) =>
    request<Transaccion>('/transacciones/retiro', { method: 'POST', body: { numeroCuenta, monto, descripcion } }),
  reversar: (id: number) => request<Transaccion>(`/transacciones/${id}/reversa`, { method: 'POST' }),
};

export const resumenApi = {
  obtener: () => request<Resumen>('/resumen'),
};

export function mensajeError(err: unknown): string {
  if (err instanceof ApiError) {
    const campos = err.errores
      ? ' (' + Object.entries(err.errores).map(([c, m]) => `${c}: ${m}`).join(', ') + ')'
      : '';
    return err.message + campos;
  }
  if (err instanceof TypeError) return 'No se pudo conectar con el servidor. Intenta nuevamente en unos minutos.';
  return err instanceof Error ? err.message : 'Error inesperado';
}
