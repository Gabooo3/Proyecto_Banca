export type Rol = 'EJECUTIVO' | 'CLIENTE';

export type TipoCuenta =
  | 'CUENTA_CORRIENTE'
  | 'CUENTA_AHORRO'
  | 'CUENTA_VISTA'
  | 'TARJETA_CREDITO'
  | 'LINEA_CREDITO';

export type TipoTransaccion = 'DEPOSITO' | 'RETIRO' | 'TRANSFERENCIA';
export type EstadoTransaccion = 'COMPLETADA' | 'REVERSADA';

export interface Usuario {
  id: number;
  rut: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
}

export interface UsuarioInput {
  rut: string;
  nombre: string;
  email: string;
  password?: string;
  rol: Rol;
  activo: boolean;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface Cuenta {
  id: number;
  numero: string;
  tipo: TipoCuenta;
  tipoDescripcion: string;
  operable: boolean;
  saldo: number;
  cupo: number;
  activa: boolean;
  titularId: number;
  titularNombre: string;
  titularRut: string;
  creadaEn: string;
}

export interface CuentaCrearInput {
  titularId: number;
  tipo: TipoCuenta;
  saldoInicial: number;
  cupo: number;
}

export interface CuentaEditarInput {
  tipo: TipoCuenta;
  cupo: number;
  activa: boolean;
}

export interface CuentaDestino {
  numero: string;
  tipoDescripcion: string;
  titularNombre: string;
}

export interface Transaccion {
  id: number;
  tipo: TipoTransaccion;
  estado: EstadoTransaccion;
  monto: number;
  descripcion: string | null;
  cuentaOrigen: string | null;
  titularOrigen: string | null;
  cuentaDestino: string | null;
  titularDestino: string | null;
  realizadaPor: string;
  fecha: string;
  reversadaPor: string | null;
  fechaReversa: string | null;
}

export interface Resumen {
  saldoTotal: number;
  totalCuentas: number;
  cuentasBloqueadas: number;
  totalClientes: number;
  movimientosHoy: number;
}
