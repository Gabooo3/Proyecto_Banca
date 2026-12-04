import type { TipoCuenta, TipoTransaccion } from './types';

const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });
const fechaFmt = new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' });

export const formatoMonto = (valor: number) => clp.format(valor);
export const formatoFecha = (iso: string) => fechaFmt.format(new Date(iso));

export const TIPOS_CUENTA: { valor: TipoCuenta; texto: string; operable: boolean }[] = [
  { valor: 'CUENTA_CORRIENTE', texto: 'Cuenta Corriente', operable: true },
  { valor: 'CUENTA_AHORRO', texto: 'Cuenta de Ahorro', operable: true },
  { valor: 'CUENTA_VISTA', texto: 'Cuenta Vista', operable: true },
  { valor: 'TARJETA_CREDITO', texto: 'Tarjeta de Crédito', operable: false },
  { valor: 'LINEA_CREDITO', texto: 'Línea de Crédito', operable: false },
];

export const etiquetaTipoTransaccion: Record<TipoTransaccion, string> = {
  DEPOSITO: 'Depósito',
  RETIRO: 'Retiro',
  TRANSFERENCIA: 'Transferencia',
};

/** "12.345.678-k" -> "12345678-K". Devuelve '' si no tiene forma de RUT. */
export function normalizarRut(rut: string): string {
  const limpio = rut.replace(/[.\-\s]/g, '').toUpperCase();
  if (!/^\d{1,8}[\dK]$/.test(limpio)) return '';
  return `${Number(limpio.slice(0, -1))}-${limpio.slice(-1)}`;
}

/** Valida el digito verificador con modulo 11 (misma regla que el backend). */
export function rutValido(rut: string): boolean {
  const normalizado = normalizarRut(rut);
  if (!normalizado) return false;
  const [cuerpo, dv] = normalizado.split('-');
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return dv === esperado;
}

/** "12345678-5" -> "12.345.678-5" */
export function formatoRut(rut: string): string {
  const [cuerpo, dv] = rut.split('-');
  if (!dv) return rut;
  return `${Number(cuerpo).toLocaleString('es-CL')}-${dv}`;
}

/** Lee JSON de localStorage sin romper la app si el dato esta corrupto. */
export function leerStorage<T>(clave: string, porDefecto: T): T {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? (JSON.parse(raw) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}
