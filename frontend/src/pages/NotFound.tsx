import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="bq-404">
      <h1>404</h1>
      <p className="text-secondary mb-4">La página que buscas no existe o fue movida.</p>
      <Link to="/" className="bq-btn-primary">Volver al inicio</Link>
    </div>
  );
}
