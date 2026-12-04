import { Outlet } from 'react-router-dom';
import Header from '../../components/Header';
import Sidebar from '../../components/Sidebar';
import { useAuth } from '../../context/AuthContext';

export default function PanelLayout() {
  const { esEjecutivo } = useAuth();
  return (
    <div className="bq-panel-page">
      <Header />
      <div className="container">
        <div className="bq-dash-layout">
          <Sidebar esEjecutivo={esEjecutivo} />
          <main className="bq-dash-main">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
