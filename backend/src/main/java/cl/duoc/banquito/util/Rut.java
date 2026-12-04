package cl.duoc.banquito.util;

/** Utilidades para el RUT chileno (normalizacion y digito verificador modulo 11). */
public final class Rut {

    private Rut() {
    }

    /** "12.345.678-k" -> "12345678-K". Devuelve null si el texto no tiene forma de RUT. */
    public static String normalizar(String rut) {
        if (rut == null) return null;
        String limpio = rut.replace(".", "").replace("-", "").replace(" ", "").trim().toUpperCase();
        if (limpio.length() < 2 || limpio.length() > 9) return null;
        String cuerpo = limpio.substring(0, limpio.length() - 1);
        char dv = limpio.charAt(limpio.length() - 1);
        if (!cuerpo.chars().allMatch(Character::isDigit)) return null;
        if (!Character.isDigit(dv) && dv != 'K') return null;
        return Long.parseLong(cuerpo) + "-" + dv;
    }

    public static boolean esValido(String rut) {
        String normalizado = normalizar(rut);
        if (normalizado == null) return false;
        String[] partes = normalizado.split("-");
        return calcularDv(Long.parseLong(partes[0])) == partes[1].charAt(0);
    }

    public static char calcularDv(long cuerpo) {
        int suma = 0;
        int factor = 2;
        while (cuerpo > 0) {
            suma += (int) (cuerpo % 10) * factor;
            cuerpo /= 10;
            factor = factor == 7 ? 2 : factor + 1;
        }
        int resto = 11 - (suma % 11);
        if (resto == 11) return '0';
        if (resto == 10) return 'K';
        return (char) ('0' + resto);
    }
}
