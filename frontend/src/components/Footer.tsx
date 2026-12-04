import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bq-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-md-3">
            <h4>Banquito</h4>
            <ul>
              <li><Link to="/">Inicio</Link></li>
              <li><Link to="/panel/cuentas">Cuentas</Link></li>
              <li><Link to="/panel/transferir">Transferencias</Link></li>
              <li><Link to={{ pathname: '/', hash: '#beneficios' }}>Beneficios</Link></li>
            </ul>
          </div>
          <div className="col-md-3">
            <h4>Ayuda</h4>
            <ul>
              <li><a href="#">Sucursales</a></li>
              <li><a href="#">Contacto</a></li>
              <li><a href="#">Preguntas frecuentes</a></li>
              <li><a href="#">Centro de seguridad</a></li>
            </ul>
          </div>
          <div className="col-md-3">
            <h4>Legal</h4>
            <ul>
              <li><a href="#">Términos y condiciones</a></li>
              <li><a href="#">Política de privacidad</a></li>
              <li><a href="#">Defensoría del cliente</a></li>
            </ul>
          </div>
          <div className="col-md-3">
            <h4>Síguenos</h4>
            <ul>
              <li><a href="#">Instagram</a></li>
              <li><a href="#">Facebook</a></li>
              <li><a href="#">LinkedIn</a></li>
              <li><a href="#">X</a></li>
            </ul>
          </div>
        </div>
        <div className="bq-footer-bottom">Banquito {new Date().getFullYear()}. Todos los derechos reservados.</div>
      </div>
    </footer>
  );
}
