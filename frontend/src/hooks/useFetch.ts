import { useCallback, useEffect, useState } from 'react';
import { mensajeError } from '../api';

/** Carga datos al montar el componente y expone recargar() para refrescar despues de un cambio. */
export function useFetch<T>(fetcher: () => Promise<T>, inicial: T) {
  const [data, setData] = useState<T>(inicial);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setData(await fetcher());
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  return { data, cargando, error, recargar };
}
