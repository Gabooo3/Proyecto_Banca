import { Outlet, Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Registro from './pages/Registro';
import CambioClave from './pages/panel/CambioClave';
import Clientes from './pages/panel/Clientes';
import Credito from './pages/panel/Credito';
import Cuentas from './pages/panel/Cuentas';
import Dashboard from './pages/panel/Dashboard';
import Movimientos from './pages/panel/Movimientos';
import Operaciones from './pages/panel/Operaciones';
import PanelLayout from './pages/panel/PanelLayout';
import Transferir from './pages/panel/Transferir';

function LayoutPublico() {
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<LayoutPublico />}>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />

      <Route path="/panel" element={<ProtectedRoute><PanelLayout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="cuentas" element={<Cuentas />} />
        <Route path="movimientos" element={<Movimientos />} />
        <Route path="credito" element={<Credito />} />
        <Route path="clave" element={<CambioClave />} />
        <Route path="transferir" element={<ProtectedRoute rol="CLIENTE"><Transferir /></ProtectedRoute>} />
        <Route path="clientes" element={<ProtectedRoute rol="EJECUTIVO"><Clientes /></ProtectedRoute>} />
        <Route path="operaciones" element={<ProtectedRoute rol="EJECUTIVO"><Operaciones /></ProtectedRoute>} />
      </Route>
    </Routes>
  );
}
