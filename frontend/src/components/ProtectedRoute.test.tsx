import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from './ProtectedRoute';

// Se simula el contexto de sesion para probar solo el componente
let usuarioSimulado: { rol: string } | null = null;
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ usuario: usuarioSimulado }) }));

function renderizar(ruta: string) {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/login" element={<p>Pantalla login</p>} />
        <Route path="/panel" element={<p>Pantalla panel</p>} />
        <Route path="/panel/clientes" element={<ProtectedRoute rol="EJECUTIVO"><p>Mantenedor clientes</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('ProtectedRoute', () => {
  it('sin sesion manda al login', () => {
    usuarioSimulado = null;
    renderizar('/panel/clientes');
    expect(screen.getByText('Pantalla login')).toBeTruthy();
  });

  it('un cliente no puede entrar a una pagina de ejecutivo', () => {
    usuarioSimulado = { rol: 'CLIENTE' };
    renderizar('/panel/clientes');
    expect(screen.getByText('Pantalla panel')).toBeTruthy();
  });

  it('el ejecutivo si puede entrar', () => {
    usuarioSimulado = { rol: 'EJECUTIVO' };
    renderizar('/panel/clientes');
    expect(screen.getByText('Mantenedor clientes')).toBeTruthy();
  });
});
