import { useState, type FormEvent } from 'react';
import { authApi, mensajeError } from '../../api';

const VACIO = { actual: '', nueva: '', confirmar: '' };

export default function CambioClave() {
  const [form, setForm] = useState(VACIO);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setOk(false);
    setError('');
    if (!form.actual) return setError('Ingresa tu clave actual.');
    if (form.nueva.length < 8 || !/\d/.test(form.nueva) || !/[a-zA-Z]/.test(form.nueva)) {
      return setError('La nueva clave debe tener al menos 8 caracteres, con letras y números.');
    }
    if (form.nueva !== form.confirmar) return setError('Las claves nuevas no coinciden.');
    setEnviando(true);
    try {
      await authApi.cambiarClave(form.actual, form.nueva);
      setOk(true);
      setForm(VACIO);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Cambio de clave</h1>
          <p>Te recomendamos cambiar tu clave periódicamente y no compartirla con nadie.</p>
        </div>
      </div>
      <div className="bq-dash-panel" style={{ maxWidth: 480 }}>
        <form className="bq-panel-body bq-form" onSubmit={handleSubmit} noValidate>
          {(['actual', 'nueva', 'confirmar'] as const).map((campo) => (
            <div className="mb-3" key={campo}>
              <label className="form-label" htmlFor={campo}>
                {campo === 'actual' ? 'Clave actual' : campo === 'nueva' ? 'Nueva clave' : 'Confirmar nueva clave'}
              </label>
              <input id={campo} type="password" className="form-control" maxLength={72} value={form[campo]}
                     autoComplete={campo === 'actual' ? 'current-password' : 'new-password'}
                     onChange={(e) => setForm({ ...form, [campo]: e.target.value })} />
            </div>
          ))}
          {error && <div className="alert alert-danger py-2">{error}</div>}
          {ok && <div className="alert alert-success py-2">Tu clave fue actualizada.</div>}
          <button className="btn btn-primary" disabled={enviando}>{enviando ? 'Guardando...' : 'Actualizar clave'}</button>
        </form>
      </div>
    </>
  );
}
