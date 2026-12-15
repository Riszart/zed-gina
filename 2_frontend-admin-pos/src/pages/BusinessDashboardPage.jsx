import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePos } from '../context/PosContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

export function BusinessDashboardPage({ onNavigate }) {
  const { user } = useAuth();
  const { turnoActivo, pedidosWeb } = usePos();
  const { showToast } = useToast();
  const esDueno = user?.rol === 'Dueno';

  const [ventasHoy, setVentasHoy] = useState([]);
  const [alertas, setAlertas] = useState({ stock_bajo: [], lotes_fefo_15_dias: [] });
  const [ofertas, setOfertas] = useState([]);
  const [ganancias, setGanancias] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const hoy = new Date().toISOString().slice(0, 10);
      const calls = [
        apiRequest(`/pos/ventas?fecha=${hoy}`),
        apiRequest('/inventario/alertas'),
        apiRequest('/ofertas'),
      ];
      if (esDueno) {
        calls.push(apiRequest('/reportes/ganancias'));
      }
      const [vRes, aRes, oRes, gRes] = await Promise.all(calls);
      setVentasHoy(vRes.data || []);
      setAlertas(aRes || { stock_bajo: [], lotes_fefo_15_dias: [] });
      setOfertas((oRes.data || []).filter((o) => o.activo));
      if (esDueno && gRes) setGanancias(gRes);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [esDueno, showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const ventasActivasHoy = ventasHoy.filter((v) => v.estado === 'Activa');
  const totalHoy = ventasActivasHoy.reduce((acc, v) => acc + Number(v.total), 0);
  const pedidosPendientes = pedidosWeb.filter((p) => p.estado !== 'PAGADO_Y_ENTREGADO' && p.estado !== 'CANCELADO');
  const maxUnidadVenta = Math.max(
    1,
    ...((ganancias?.por_unidad || []).map((u) => Number(u.ventas)))
  );

  return (
    <div style={{ display: 'grid', gap: '1.15rem' }}>
      {/* KPIs Operativos (Dueño y Administrador) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Ventas de Hoy ({ventasActivasHoy.length} boletas)</div>
          <div className="kpi-value">S/ {totalHoy.toFixed(2)}</div>
          <div className="kpi-sub">Caja: {turnoActivo ? `Turno #${turnoActivo.id} Abierto` : 'Sin turno abierto'}</div>
        </div>
        <div className="kpi-card gold">
          <div className="kpi-label">Pedidos Web Pendientes</div>
          <div className="kpi-value">{pedidosPendientes.length}</div>
          <div className="kpi-sub">Con prioridad de stock local</div>
        </div>
        <div className="kpi-card danger">
          <div className="kpi-label">Alertas Stock / Vencimientos FEFO</div>
          <div className="kpi-value">
            {alertas.stock_bajo.length} / {alertas.lotes_fefo_15_dias.length}
          </div>
          <div className="kpi-sub">Bajo stock mínimo / Vencen en ≤15 días</div>
        </div>
        <div className="kpi-card success">
          <div className="kpi-label">Ofertas Vigentes Activas</div>
          <div className="kpi-value">{ofertas.length}</div>
          <div className="kpi-sub">Publicadas en POS y Tienda Web</div>
        </div>
      </div>

      {/* KPIs Financieros Exclusivos del Dueño */}
      {esDueno && ganancias && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Ventas Brutas (Últimos 15 días)</div>
            <div className="kpi-value">S/ {Number(ganancias.resumen?.ventas_brutas || 0).toFixed(2)}</div>
            <div className="kpi-sub">Solo ventas activas consolidadas</div>
          </div>
          <div className="kpi-card gold">
            <div className="kpi-label">Costo Histórico Real (RN-06)</div>
            <div className="kpi-value">S/ {Number(ganancias.resumen?.costo_historico_total || 0).toFixed(2)}</div>
            <div className="kpi-sub">Calculado con costo_unitario_momento</div>
          </div>
          <div className="kpi-card success">
            <div className="kpi-label">Ganancia Neta Real (Exclusivo Dueño)</div>
            <div className="kpi-value" style={{ color: 'var(--color-success)' }}>
              S/ {Number(ganancias.resumen?.ganancia_neta_real || 0).toFixed(2)}
            </div>
            <div className="kpi-sub">Rentabilidad real del periodo</div>
          </div>
          <div className="kpi-card danger">
            <div className="kpi-label">Cartera por Cobrar (Fiados)</div>
            <div className="kpi-value" style={{ color: 'var(--color-danger)' }}>
              S/ {(ganancias.cartera_fiados || []).reduce((a, c) => a + Number(c.saldo_deuda), 0).toFixed(2)}
            </div>
            <div className="kpi-sub">{(ganancias.cartera_fiados || []).length} clientes con deuda vigente</div>
          </div>
        </div>
      )}

      {/* Accesos Rápidos */}
      <div className="card">
        <div className="section-header" style={{ marginBottom: '0.6rem' }}>
          <h3>Accesos Rápidos del Negocio</h3>
        </div>
        <div className="pills-row">
          <Button onClick={() => onNavigate('pos')}>🖥️ Abrir Caja Registradora (POS)</Button>
          <Button variant="secondary" onClick={() => onNavigate('ventas')}>📈 Ver Ventas (Local y Web)</Button>
          <Button variant="secondary" onClick={() => onNavigate('productos')}>📦 Productos</Button>
          <Button variant="secondary" onClick={() => onNavigate('stock')}>📊 Stock y Lotes</Button>
          <Button variant="secondary" onClick={() => onNavigate('ofertas')}>🏷️ Ofertas Masivas</Button>
          <Button variant="secondary" onClick={() => onNavigate('compras')}>🚚 Compras</Button>
          <Button variant="secondary" onClick={() => onNavigate('proveedores')}>🏢 Proveedores</Button>
        </div>
      </div>

      {/* Rentabilidad por Unidad + Top Productos (Solo Dueño) */}
      {esDueno && ganancias && (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>Rentabilidad por Unidad de Negocio</h3>
            {(ganancias.por_unidad || []).length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>Sin ventas registradas en los últimos 15 días.</p>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {ganancias.por_unidad.map((u) => {
                  const pct = Math.min(100, Math.round((Number(u.ventas) / maxUnidadVenta) * 100));
                  return (
                    <div key={u.unidad}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                        <strong>{u.unidad}</strong>
                        <span>
                          Ventas: <strong>S/ {Number(u.ventas).toFixed(2)}</strong> · Ganancia:{' '}
                          <strong style={{ color: 'var(--color-success)' }}>S/ {Number(u.ganancia).toFixed(2)}</strong>
                        </span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>Top Productos Más Vendidos</h3>
            <table className="data-table">
              <thead><tr><th>Producto</th><th>Cant.</th><th>Total</th></tr></thead>
              <tbody>
                {(ganancias.top_productos || []).slice(0, 6).map((p, idx) => (
                  <tr key={idx}>
                    <td>{p.nombre}</td>
                    <td>{Number(p.cantidad_vendida).toFixed(2)}</td>
                    <td><strong>S/ {Number(p.total_vendido).toFixed(2)}</strong></td>
                  </tr>
                ))}
                {(!ganancias.top_productos || ganancias.top_productos.length === 0) && (
                  <tr><td colSpan={3}>Sin ventas registradas aún.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Alertas Operativas (Dueño y Administrador) */}
      <div className="two-col-grid">
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem' }}>Lotes Próximos a Vencer (FEFO ≤ 15 días)</h3>
          <table className="data-table">
            <thead><tr><th>Producto</th><th>Lote</th><th>Vencimiento</th><th>Disp.</th></tr></thead>
            <tbody>
              {alertas.lotes_fefo_15_dias.slice(0, 6).map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.producto?.nombre}</strong></td>
                  <td>{l.codigo_lote}</td>
                  <td><Badge tone="warning">{l.fecha_vencimiento}</Badge></td>
                  <td>{Number(l.cantidad_disponible).toFixed(2)}</td>
                </tr>
              ))}
              {alertas.lotes_fefo_15_dias.length === 0 && (
                <tr><td colSpan={4}>Sin lotes críticos por vencer.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '0.75rem' }}>Productos con Stock Bajo</h3>
          <table className="data-table">
            <thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th></tr></thead>
            <tbody>
              {alertas.stock_bajo.slice(0, 6).map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.nombre}</strong></td>
                  <td><Badge tone="danger">{Number(p.stock).toFixed(2)}</Badge></td>
                  <td>{Number(p.stock_minimo).toFixed(2)}</td>
                </tr>
              ))}
              {alertas.stock_bajo.length === 0 && (
                <tr><td colSpan={3}>Todos los productos están por encima del stock mínimo.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
