import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface Slide {
  imagen: string;
  etiqueta: string;
  titulo: string;
  texto: string;
  boton: string;
  destino: string;
}

const SLIDES: Slide[] = [
  {
    imagen: '/img/carrusel/slide-1.jpg',
    etiqueta: 'Beneficio exclusivo',
    titulo: 'Tu primera cuenta sin costo',
    texto: 'Abre tu cuenta en minutos, sin papeleo y con todos los beneficios digitales de Banquito desde el primer día.',
    boton: 'Hazte cliente',
    destino: '/registro',
  },
  {
    imagen: '/img/carrusel/slide-2.jpg',
    etiqueta: 'Crédito',
    titulo: 'Crédito de consumo con tasa preferente',
    texto: 'Financia tus proyectos hasta en 60 cuotas con la tasa más conveniente. Simula tu crédito en línea.',
    boton: 'Simular ahora',
    destino: '/panel/credito',
  },
  {
    imagen: '/img/carrusel/slide-3.jpg',
    etiqueta: 'Seguridad',
    titulo: 'Transferencias seguras y al instante',
    texto: 'Realiza tus transferencias en segundos con la máxima seguridad y sin comisiones entre cuentas Banquito.',
    boton: 'Transferir',
    destino: '/panel/transferir',
  },
];

const INTERVALO_MS = 5000;

export default function Carrusel() {
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(false);

  // Autoplay: avanza cada 5 segundos salvo que el mouse este encima
  useEffect(() => {
    if (pausado) return;
    const id = setInterval(() => setActivo((i) => (i + 1) % SLIDES.length), INTERVALO_MS);
    return () => clearInterval(id);
  }, [pausado]);

  const ir = (delta: number) => setActivo((i) => (i + delta + SLIDES.length) % SLIDES.length);

  return (
    <section className="bq-carrusel">
      <div className="container">
        <div className="bq-carrusel-marco" onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}>
          {SLIDES.map((s, i) => (
            <div key={s.titulo} className={i === activo ? 'bq-carrusel-slide activo' : 'bq-carrusel-slide'}
                 aria-hidden={i !== activo}>
              <div className="bq-slide">
                <div className="bq-slide-img" style={{ backgroundImage: `url('${s.imagen}')` }} />
                <div className="bq-slide-body">
                  <span className="bq-slide-tag">{s.etiqueta}</span>
                  <h2 className="bq-slide-title">{s.titulo}</h2>
                  <p className="bq-slide-text">{s.texto}</p>
                  <Link to={s.destino} className="bq-btn-primary">{s.boton}</Link>
                </div>
              </div>
            </div>
          ))}
          <button type="button" className="bq-carrusel-flecha izq" onClick={() => ir(-1)} aria-label="Anterior">
            &#8249;
          </button>
          <button type="button" className="bq-carrusel-flecha der" onClick={() => ir(1)} aria-label="Siguiente">
            &#8250;
          </button>
        </div>
        <div className="bq-carrusel-puntos">
          {SLIDES.map((s, i) => (
            <button key={s.titulo} type="button" className={i === activo ? 'activo' : ''}
                    onClick={() => setActivo(i)} aria-label={`Ir a la diapositiva ${i + 1}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
