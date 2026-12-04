import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { mensajeError } from '../api';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { rutValido } from '../utils';

const VACIO = { rut: '', nombre: '', email: '', password: '', confirmar: '' };

export default function Registro() {
  const { usuario, registrarse } = useAuth();
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/panel" replace />;

  function validar() {
    const e: Record<string, string> = {};
    if (!rutValido(form.rut)) e.rut = 'RUT inválido. Revisa el dígito verificador.';
    if (form.nombre.trim().length < 3) e.nombre = 'Ingresa tu nombre completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Ingresa un email válido.';
    if (form.password.length < 8 || !/\d/.test(form.password) || !/[a-zA-Z]/.test(form.password)) {
      e.password = 'Mínimo 8 caracteres, con letras y números.';
    }
    if (form.password !== form.confirmar) e.confirmar = 'Las claves no coinciden.';
    setErrores(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validar()) return;
    setEnviando(true);
    setError('');
    try {
      await registrarse({ rut: form.rut, nombre: form.nombre.trim(), email: form.email.trim(), password: form.password });
    } catch (err) {
      setError(mensajeError(err));
      setEnviando(false);
    }
  }

  const campo = (nombre: keyof typeof VACIO, etiqueta: string, tipo = 'text', extra: Record<string, unknown> = {}) => (
    <div className="mb-3">
      <label htmlFor={nombre} className="form-label">{etiqueta}</label>
      <input id={nombre} type={tipo} className={`form-control ${errores[nombre] ? 'is-invalid' : ''}`}
             value={form[nombre]} onChange={(e) => setForm({ ...form, [nombre]: e.target.value })} {...extra} />
      {errores[nombre] && <div className="invalid-feedback">{errores[nombre]}</div>}
    </div>
  );

  return (
    <div className="bq-auth-page">
      <main className="bq-login-card ancha">
        <div className="bq-login-header">
          <Logo />
          <h1>Hazte cliente</h1>
          <p>Abre tu Cuenta Vista sin costo en menos de un minuto.</p>
        </div>
        <form className="bq-login-body bq-form" onSubmit={handleSubmit} noValidate>
          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
          {campo('rut', 'RUT', 'text', { maxLength: 12, placeholder: '12.345.678-9', autoFocus: true })}
          {campo('nombre', 'Nombre completo', 'text', { maxLength: 80, autoComplete: 'name' })}
          {campo('email', 'Email', 'email', { maxLength: 120, autoComplete: 'email' })}
          <div className="row g-3">
            <div className="col-sm-6">{campo('password', 'Clave', 'password', { maxLength: 72, autoComplete: 'new-password' })}</div>
            <div className="col-sm-6">{campo('confirmar', 'Confirmar clave', 'password', { maxLength: 72, autoComplete: 'new-password' })}</div>
          </div>
          <button type="submit" className="bq-btn-block mt-2" disabled={enviando}>
            {enviando ? 'Creando tu cuenta...' : 'Abrir mi cuenta'}
          </button>
          <div className="bq-login-links">
            <Link to="/">Volver al inicio</Link>
            <Link to="/login">Ya soy cliente</Link>
          </div>
        </form>
      </main>
    </div>
  );
}
