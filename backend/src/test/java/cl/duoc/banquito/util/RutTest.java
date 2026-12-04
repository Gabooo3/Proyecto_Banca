package cl.duoc.banquito.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RutTest {

    @Test
    void normalizaPuntosGuionYMinuscula() {
        assertEquals("12345678-5", Rut.normalizar("12.345.678-5"));
        assertEquals("10000013-K", Rut.normalizar("10000013k"));
        assertNull(Rut.normalizar("abc"));
    }

    @Test
    void validaDigitoVerificador() {
        assertTrue(Rut.esValido("11.111.111-1"));
        assertTrue(Rut.esValido("22222222-2"));
        assertTrue(Rut.esValido("12345678-5"));
        assertFalse(Rut.esValido("12345678-9"));
        assertFalse(Rut.esValido(""));
    }
}
