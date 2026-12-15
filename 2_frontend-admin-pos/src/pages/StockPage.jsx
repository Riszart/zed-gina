import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { StockAlertBadge } from '../components/inventario/StockAlertBadge';
import { ExpiryLotRow } from '../components/inventario/ExpiryLotRow';
import { StockAdjustModal } from '../components/inventario/StockAdjustModal';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

export function StockPage() {
  const { showToast } = useToast();
  const [productos, setProductos] = useState([]);
  const [alertas, setAlertas] = useState({ stock_bajo: [], lotes_fefo_15_dias: [] });
  const [ajustes, setAjustes] = useState([]);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [soloCriticos, setSoloCriticos] = useState(false);
  const [loteForm, setLoteForm] = useState({
    id_producto: '',
    codigo_lote: '',
    cantidad_inicial: '',
    fecha_vencimiento: '',
  });

  const cargar = useCallback(async () => {
    try {
      const [pRes, aRes, ajRes] = await Promise.all([
        apiRequest('/productos'),
        apiRequest('/inventario/alertas'),
        apiRequest('/inventario/ajustes'),
      ]);
      setProductos(pRes.data || []);
      setAlertas(aRes || { stock_bajo: [], lotes_fefo_15_dias: [] });
      setAjustes(ajRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const registrarLote = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/productos/${loteForm.id_producto}/lotes`, {
        method: 'POST',
        body: {
          codigo_lote: loteForm.codigo_lote || null,
          cantidad_inicial: Number(loteForm.cantidad_inicial),
          fecha_vencimiento: loteForm.fecha_vencimiento,
        },
      });
      showToast('Lote FEFO registrado correctamente.', 'success');
      setLoteForm({ id_producto: '', codigo_lote: '', cantidad_inicial: '', fecha_vencimiento: '' });
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const listaStock = soloCriticos
    ? productos.filter((p) => Number(p.stock) <= Number(p.stock_minimo))
    : productos;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Productos Activos en Stock</div>
          <div className="kpi-value">{productos.length}</div>
          <div className="kpi-sub">Control decimal (hasta 3 dec. para kg)</div>
        </div>
        <div className="kpi-card danger">
          <div className="kpi-label">Productos en Stock Mínimo / Agotados</div>
          <div className="kpi-value">{alertas.stock_bajo.length}</div>
          <div className="kpi-sub">Requieren reposición inmediata</div>
        </div>
        <div className="kpi-card gold">
          <div className="kpi-label">Lotes por Vencer (≤ 15 días FEFO)</div>
          <div className="kpi-value">{alertas.lotes_fefo_15_dias.length}</div>
          <div className="kpi-sub">Priorizar salida o liquidación</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Ajustes de Stock Registrados</div>
          <div className="kpi-value">{ajustes.length}</div>
          <div className="kpi-sub">Mermas, daños, vencimientos y conteos</div>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h3>Alertas de Vencimiento FEFO (Próximos 15 días)</h3>
          <Button onClick={() => setAdjustOpen(true)}>⚖️ Registrar Ajuste de Stock</Button>
        </div>
        <table className="data-table">
          <thead>
            <tr><th>Producto</th><th>Código Lote</th><th>Disponible</th><th>Vencimiento</th><th>Estado FEFO</th></tr>
          </thead>
          <tbody>
            {alertas.lotes_fefo_15_dias.map((l) => <ExpiryLotRow key={l.id} lote={l} />)}
            {alertas.lotes_fefo_15_dias.length === 0 && (
              <tr><td colSpan={5}>Sin lotes próximos a vencer.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Registrar Nuevo Lote con Fecha de Vencimiento</h3>
        <form onSubmit={registrarLote} className="form-grid">
          <div className="field-group">
            <label className="field-label">Producto *</label>
            <select
              className="field-input"
              value={loteForm.id_producto}
              onChange={(e) => setLoteForm({ ...loteForm, id_producto: e.target.value })}
              required
            >
              <option value="">-- Seleccionar --</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>
          <Input label="Código de Lote" placeholder="Ej: L-2026-A" value={loteForm.codigo_lote} onChange={(e) => setLoteForm({ ...loteForm, codigo_lote: e.target.value })} />
          <Input type="number" step="0.001" label="Cantidad *" value={loteForm.cantidad_inicial} onChange={(e) => setLoteForm({ ...loteForm, cantidad_inicial: e.target.value })} required />
          <Input type="date" label="Fecha Vencimiento *" value={loteForm.fecha_vencimiento} onChange={(e) => setLoteForm({ ...loteForm, fecha_vencimiento: e.target.value })} required />
          <div style={{ alignSelf: 'end' }}>
            <Button type="submit" block>Registrar Lote</Button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="section-header">
          <h3>Existencias Actuales en Almacén</h3>
          <div className="pills-row">
            <button type="button" className={`pill-btn ${!soloCriticos ? 'active' : ''}`} onClick={() => setSoloCriticos(false)}>
              Todos ({productos.length})
            </button>
            <button type="button" className={`pill-btn ${soloCriticos ? 'active' : ''}`} onClick={() => setSoloCriticos(true)}>
              Solo Stock Crítico ({alertas.stock_bajo.length})
            </button>
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr><th>Producto</th><th>Unidad</th><th>Stock Actual</th><th>Stock Mínimo</th><th>Nivel</th></tr>
          </thead>
          <tbody>
            {listaStock.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.nombre}</strong></td>
                <td>{p.tipo_unidad}</td>
                <td><strong>{Number(p.stock).toFixed(p.tipo_unidad === 'Kilogramo' ? 3 : 0)}</strong></td>
                <td>{Number(p.stock_minimo).toFixed(p.tipo_unidad === 'Kilogramo' ? 3 : 0)}</td>
                <td><StockAlertBadge stock={p.stock} stockMinimo={p.stock_minimo} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Historial de Ajustes de Inventario</h3>
        <table className="data-table">
          <thead>
            <tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Variación</th><th>Stock Resultante</th><th>Motivo</th><th>Usuario</th></tr>
          </thead>
          <tbody>
            {ajustes.map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.fecha).toLocaleString('es-PE')}</td>
                <td><strong>{a.producto?.nombre}</strong></td>
                <td><Badge tone="warning">{a.tipo}</Badge></td>
                <td style={{ fontWeight: 700, color: Number(a.cantidad) < 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                  {Number(a.cantidad) > 0 ? `+${Number(a.cantidad).toFixed(3)}` : Number(a.cantidad).toFixed(3)}
                </td>
                <td>{Number(a.stock_resultante).toFixed(3)}</td>
                <td>{a.motivo}</td>
                <td>{a.usuario?.username || '—'}</td>
              </tr>
            ))}
            {ajustes.length === 0 && <tr><td colSpan={7}>Sin ajustes registrados todavía.</td></tr>}
          </tbody>
        </table>
      </div>

      <StockAdjustModal open={adjustOpen} onClose={() => setAdjustOpen(false)} productos={productos} onSaved={cargar} />
    </div>
  );
}
