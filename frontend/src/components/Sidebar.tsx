import { Link, NavLink } from 'react-router-dom';

interface Enlace {
  texto: string;
  ruta: string;
  hash?: string;
}

interface Grupo {
  titulo: string;
  enlaces: Enlace[];
}

const GRUPOS_EJECUTIVO: Grupo[] = [
  {
    titulo: 'Principal',
    enlaces: [
      { texto: 'Inicio', ruta: '/panel' },
      { texto: 'Clientes', ruta: '/panel/clientes' },
      { texto: 'Cuentas', ruta: '/panel/cuentas' },
      { texto: 'Operaciones de caja', ruta: '/panel/operaciones' },
      { texto: 'Transacciones', ruta: '/panel/movimientos' },
    ],
  },
  { titulo: 'Herramientas', enlaces: [{ texto: 'Simulador de crédito', ruta: '/panel/credito' }] },
  { titulo: 'Seguridad', enlaces: [{ texto: 'Cambio de clave', ruta: '/panel/clave' }] },
];

const GRUPOS_CLIENTE: Grupo[] = [
  {
    titulo: 'Principal',
    enlaces: [
      { texto: 'Inicio', ruta: '/panel' },
      { texto: 'Mis cuentas', ruta: '/panel/cuentas' },
      { texto: 'Transferir', ruta: '/panel/transferir' },
      { texto: 'Movimientos', ruta: '/panel/movimientos' },
    ],
  },
  {
    titulo: 'Más opciones',
    enlaces: [
      { texto: 'Simulador de crédito', ruta: '/panel/credito' },
      { texto: 'Beneficios', ruta: '/', hash: '#beneficios' },
    ],
  },
  { titulo: 'Seguridad', enlaces: [{ texto: 'Cambio de clave', ruta: '/panel/clave' }] },
];

export default function Sidebar({ esEjecutivo }: { esEjecutivo: boolean }) {
  const grupos = esEjecutivo ? GRUPOS_EJECUTIVO : GRUPOS_CLIENTE;
  return (
    <aside className="bq-dash-sidebar">
      {grupos.map((g) => (
        <div className="bq-dash-sidebar-group" key={g.titulo}>
          <p className="bq-dash-sidebar-title">{g.titulo}</p>
          {g.enlaces.map((e) =>
            e.hash ? (
              <Link key={e.texto} to={{ pathname: e.ruta, hash: e.hash }} className="bq-dash-sidebar-link">
                <span className="dot" />
                <span>{e.texto}</span>
              </Link>
            ) : (
              <NavLink key={e.texto} to={e.ruta} end={e.ruta === '/panel'}
                       className={({ isActive }) => (isActive ? 'bq-dash-sidebar-link active' : 'bq-dash-sidebar-link')}>
                <span className="dot" />
                <span>{e.texto}</span>
              </NavLink>
            ),
          )}
        </div>
      ))}
    </aside>
  );
}
