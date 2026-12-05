import { describe, expect, it } from 'vitest';
import { formatoMonto, formatoRut, leerStorage, normalizarRut, rutValido } from './utils';

describe('rutValido', () => {
  it('acepta RUT con digito verificador correcto', () => {
    expect(rutValido('11111111-1')).toBe(true);
    expect(rutValido('12.345.678-5')).toBe(true);
  });

  it('acepta K mayuscula o minuscula', () => {
    expect(rutValido('10000013-k')).toBe(true);
    expect(rutValido('10000013-K')).toBe(true);
  });

  it('rechaza digito verificador incorrecto', () => {
    expect(rutValido('11111111-2')).toBe(false);
  });

  it('rechaza textos que no son RUT', () => {
    expect(rutValido('')).toBe(false);
    expect(rutValido('hola')).toBe(false);
  });
});

describe('normalizarRut y formatoRut', () => {
  it('quita puntos y deja la K en mayuscula', () => {
    expect(normalizarRut('12.345.678-k')).toBe('12345678-K');
  });

  it('devuelve vacio si no tiene forma de RUT', () => {
    expect(normalizarRut('abc')).toBe('');
  });

  it('agrega los puntos para mostrar', () => {
    expect(formatoRut('12345678-5')).toBe('12.345.678-5');
  });
});

describe('formatoMonto', () => {
  it('formatea pesos chilenos', () => {
    expect(formatoMonto(1500000)).toContain('1.500.000');
  });
});

describe('leerStorage', () => {
  it('devuelve el valor por defecto si el dato esta corrupto', () => {
    localStorage.setItem('dato', '{roto');
    expect(leerStorage('dato', 'defecto')).toBe('defecto');
  });

  it('lee un JSON guardado', () => {
    localStorage.setItem('dato', JSON.stringify({ a: 1 }));
    expect(leerStorage('dato', null)).toEqual({ a: 1 });
  });
});
