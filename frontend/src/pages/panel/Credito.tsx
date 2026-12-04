import { useMemo, useState } from 'react';
import { formatoMonto } from '../../utils';

const TASA_MENSUAL = 0.0129;
const PLAZOS = [6, 12, 18, 24, 36, 48, 60];

/** Cuota fija (sistema frances): C = P * i / (1 - (1 + i)^-n) */
function calcularCuota(monto: number, tasa: number, cuotas: number) {
  return (monto * tasa) / (1 - Math.pow(1 + tasa, -cuotas));
}

export default function Credito() {
  const [monto, setMonto] = useState(3_000_000);
  const [cuotas, setCuotas] = useState(24);
  const [solicitado, setSolicitado] = useState(false);

  const resultado = useMemo(() => {
    const cuota = Math.round(calcularCuota(monto, TASA_MENSUAL, cuotas));
    const total = cuota * cuotas;
    return { cuota, total, intereses: total - monto };
  }, [monto, cuotas]);

  return (
    <>
      <div className="bq-page-header">
        <div>
          <h1>Simulador de crédito de consumo</h1>
          <p>Calcula tu cuota con una tasa preferente de {(TASA_MENSUAL * 100).toFixed(2).replace('.', ',')}% mensual.</p>
        </div>
      </div>
      <div className="bq-grid-form">
        <div className="bq-dash-panel">
          <div className="bq-panel-body bq-form">
            <div className="mb-4">
              <label className="form-label" htmlFor="monto">Monto a solicitar: <strong>{formatoMonto(monto)}</strong></label>
              <input id="monto" type="range" className="form-range" min={500_000} max={30_000_000} step={100_000}
                     value={monto} onChange={(e) => { setMonto(Number(e.target.value)); setSolicitado(false); }} />
              <div className="d-flex justify-content-between small text-secondary">
                <span>{formatoMonto(500_000)}</span><span>{formatoMonto(30_000_000)}</span>
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="cuotas">Número de cuotas</label>
              <select id="cuotas" className="form-select" value={cuotas}
                      onChange={(e) => { setCuotas(Number(e.target.value)); setSolicitado(false); }}>
                {PLAZOS.map((p) => <option key={p} value={p}>{p} cuotas</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="bq-dash-panel">
          <div className="bq-dash-panel-header"><h2>Resultado de la simulación</h2></div>
          <div className="bq-panel-body">
            <div className="bq-dash-cards mb-4">
              <div className="bq-dash-card">
                <p className="bq-dash-card-label">Cuota mensual</p>
                <p className="bq-dash-card-value">{formatoMonto(resultado.cuota)}</p>
              </div>
              <div className="bq-dash-card">
                <p className="bq-dash-card-label">Costo total</p>
                <p className="bq-dash-card-value">{formatoMonto(resultado.total)}</p>
              </div>
              <div className="bq-dash-card">
                <p className="bq-dash-card-label">Intereses</p>
                <p className="bq-dash-card-value">{formatoMonto(resultado.intereses)}</p>
              </div>
            </div>
            {solicitado ? (
              <div className="alert alert-success mb-0">
                Recibimos tu solicitud por {formatoMonto(monto)} en {cuotas} cuotas. Un ejecutivo te contactará dentro de 48 horas hábiles.
              </div>
            ) : (
              <button type="button" className="bq-btn-emerald border-0" onClick={() => setSolicitado(true)}>Solicitar este crédito</button>
            )}
            <p className="small text-secondary mt-3 mb-0">
              Simulación referencial. No incluye seguros ni impuesto de timbres y estampillas.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
