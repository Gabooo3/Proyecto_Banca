import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Carrusel from '../components/Carrusel';

const BENEFICIOS = [
  { img: 'ben-1.jpg', etiqueta: 'Destacado', titulo: 'Autocompara', texto: 'Acumula 12.000 millas y participa por entradas para tus próximos conciertos.' },
  { img: 'ben-2.jpg', etiqueta: 'Destacado', titulo: 'Alianza Inmobiliaria', texto: 'Más de 200 propiedades con descuento exclusivo para clientes Banquito.' },
  { img: 'ben-3.jpg', etiqueta: 'Destacado', titulo: 'Invita y gana', texto: 'Trae a 2 amigos a contratar su cuenta y gana $18.000 en tu cuenta corriente.' },
  { img: 'ben-4.jpg', etiqueta: 'Música', titulo: 'La música nos conecta', texto: 'Participa por invitaciones dobles a tu próximo concierto favorito.' },
  { img: 'ben-5.jpg', etiqueta: 'Ahorro', titulo: '3 meses gratis de plan', texto: 'Solicítalo con tu Plan Cuenta Corriente y comienza a ahorrar desde el primer día.' },
  { img: 'ben-6.jpg', etiqueta: 'Recompensas', titulo: 'Banquito Rewards', texto: 'Es el momento de disfrutar todos los beneficios que tenemos preparados para ti.' },
];

const CATEGORIAS = ['Sabores', 'Viajes', 'Sustentable', 'Bienestar', 'Panoramas', 'Marcas'];

const ALTERNATIVAS = [
  { img: 'cat-1.jpg', titulo: 'Tu viaje comienza con beneficios', texto: 'Disfruta descuentos desde el aeropuerto hasta tu destino.' },
  { img: 'cat-2.jpg', titulo: 'Renueva tu auto con tasa preferencial', texto: 'Financia tu vehículo con una tasa desde 0,99% mensual.' },
  { img: 'cat-3.jpg', titulo: 'Contrata tu Seguro de Viaje', texto: 'Viaja tranquilo con la cobertura que necesitas.' },
];

export default function Home() {
  const { hash } = useLocation();

  // Permite llegar a /#beneficios desde cualquier pagina y bajar directo a la seccion
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  return (
    <>
      <Carrusel />

      <section className="bq-section" id="beneficios">
        <div className="container">
          <h2 className="bq-section-title">Beneficios pensados para ti</h2>
          <p className="bq-section-subtitle">
            Descubre todas las ventajas de ser cliente Banquito. Ahorra, gana y aprovecha descuentos exclusivos en tus
            marcas favoritas.
          </p>
          <div className="bq-beneficios-grid">
            {BENEFICIOS.map((b) => (
              <article className="bq-beneficio-card" key={b.titulo}>
                <div className="bq-beneficio-img" style={{ backgroundImage: `url('/img/beneficios/${b.img}')` }} />
                <div className="bq-beneficio-body">
                  <span className="bq-beneficio-tag">{b.etiqueta}</span>
                  <h3 className="bq-beneficio-title">{b.titulo}</h3>
                  <p className="bq-beneficio-text">{b.texto}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bq-section bq-section-alt">
        <div className="container">
          <h2 className="bq-section-title">Conoce otras categorías</h2>
          <p className="bq-section-subtitle">Explora los beneficios disponibles según tus intereses.</p>
          <div className="bq-categorias-grid">
            {CATEGORIAS.map((c) => <div className="bq-categoria-item" key={c}>{c}</div>)}
          </div>
          <div className="bq-alternativas">
            {ALTERNATIVAS.map((a) => (
              <div className="bq-alternativa" key={a.titulo}>
                <div className="bq-alternativa-img" style={{ backgroundImage: `url('/img/categorias/${a.img}')` }} />
                <h3 className="bq-alternativa-title">{a.titulo}</h3>
                <p className="bq-alternativa-text">{a.texto}</p>
              </div>
            ))}
          </div>
          <div className="bq-categorias-cta">
            <Link to="/registro" className="bq-btn-emerald">Hazte cliente</Link>
          </div>
        </div>
      </section>
    </>
  );
}
