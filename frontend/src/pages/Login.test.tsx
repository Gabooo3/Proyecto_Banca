import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Login from './Login';

const iniciarSesion = vi.fn();
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ usuario: null, iniciarSesion }) }));

function llenarYEnviar(rut: string, clave: string) {
  render(<MemoryRouter><Login /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('RUT'), { target: { value: rut } });
  fireEvent.change(screen.getByLabelText('Clave'), { target: { value: clave } });
  fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
}

afterEach(() => {
  cleanup();
  iniciarSesion.mockClear();
});

describe('Formulario de login', () => {
  it('muestra error si el RUT no es valido y no llama al backend', () => {
    llenarYEnviar('11111111-2', 'Cliente123');
    expect(screen.getByText('El RUT ingresado no es válido.')).toBeTruthy();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it('pide la clave si viene vacia', () => {
    llenarYEnviar('22222222-2', '');
    expect(screen.getByText('Ingresa tu clave.')).toBeTruthy();
  });

  it('con datos correctos llama a iniciarSesion', () => {
    llenarYEnviar('22222222-2', 'Cliente123');
    expect(iniciarSesion).toHaveBeenCalledWith('22222222-2', 'Cliente123');
  });
});
