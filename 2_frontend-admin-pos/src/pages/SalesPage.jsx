import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { ReceiptPreviewModal } from '../components/pos/ReceiptPreviewModal';

export function SalesPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('general'); // 'general' | 'local' | 'web'
  const [ventasLocal, setVentasLocal] = useState([]);
  const [pedidosWeb, setPedidosWeb] = useState([]);
  const [boletaModal, setBoletaModal] = useState(null);
  const [filtroMetodo, setFiltroMetodo] = useState('TODOS');
  const [filtroEstadoWeb, setFiltroEstadoWeb] = useState('TODOS');
  const [checkedWebIds, setCheckedWebIds] = useState({});

  const cargar = useCallback(async () => {
    try {
      const [vRes, wRes] = await Promise.all([
        apiRequest('/pos/ventas'),
        apiRequest('/web/pedidos'),
      ]);
      setVentasLocal(vRes.data || []);
      setPedidosWeb(wRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const ventasLocalActivas = useMemo(
    () => ventasLocal.filter((v) => v.estado === 'Activa'),
    [ventasLocal]
  );

  const ventasWebConfirmadas = useMemo(
    () => pedidosWeb.filter((p) => p.estado === 'PAGADO_Y_ENTREGADO'),
    [pedidosWeb]
  );

  const totalLocal = useMemo(
    () => ventasLocalActivas.reduce((a, v) => a + Number(v.total), 0),
    [ventasLocalActivas]
  );

  const totalWeb = useMemo(
    () => ventasWebConfirmadas.reduce((a, p) => a + Number(p.total), 0),
    [ventasWebConfirmadas]
  );

  const totalGeneral = totalLocal + totalWeb;
  const totalOperaciones = ventasLocalActivas.length + ventasWebConfirmadas.length;
  const ticketPromedio = totalOperaciones > 0 ? totalGeneral / totalOperaciones : 0;

  // Datos agrupados por día para la gráfica comparativa Local vs Sitio Web
  const serieDiaria = useMemo(() => {
    const mapa = {};
    ventasLocalActivas.forEach((v) => {
      const d = (v.fecha || '').slice(0, 10);
      if (!d) return;
      if (!mapa[d]) mapa[d] = { fecha: d, local: 0, web: 0 };
      mapa[d].local += Number(v.total);
    });
    ventasWebConfirmadas.forEach((p) => {
      const d = (p.fecha_pedido || '').slice(0, 10);
      if (!d) return;
      if (!mapa[d]) mapa[d] = { fecha: d, local: 0, web: 0 };
      mapa[d].web += Number(p.total);
    });
    return Object.values(mapa).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(-10);
  }, [ventasLocalActivas, ventasWebConfirmadas]);

  const maxDiario = useMemo(
    () => Math.max(10, ...serieDiaria.map((d) => d.local + d.web)),
    [serieDiaria]
  );

  // Desglose por método de pago en Local
  const porMetodo = useMemo(() => {
    const map = { Efectivo: 0, 'Billetera Digital': 0, Mixto: 0, 'Crédito': 0 };
    ventasLocalActivas.forEach((v) => {
      map[v.metodo_pago] = (map[v.metodo_pago] || 0) + Number(v.total);
    });
    return Object.entries(map);
  }, [ventasLocalActivas]);

  const abrirBoleta = (v) => {
    setBoletaModal({
      numero_boleta: v.numero_boleta,
      fecha: new Date(v.fecha).toLocaleString('es-PE'),
      metodo_pago: v.metodo_pago,
      subtotal: v.subtotal,
      igv: v.igv,
      total: v.total,
      items: (v.detalles || []).map((d) => ({
        nombre: d.producto?.nombre || `Producto #${d.id_producto}`,
        presentacion_nombre: d.presentacion?.nombre_presentacion,
        tipo_unidad: d.producto?.tipo_unidad || 'Unidad',
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario,
        subtotal: d.subtotal,
      })),
    });
  };

  const anularVenta = async (ventaId) => {
    const motivo = window.prompt('Ingrese motivo obligatorio de anulación (mín. 5 caracteres):');
    if (!motivo || motivo.trim().length < 5) return;
    try {
      await apiRequest(`/ventas/${ventaId}/anular`, { method: 'POST', body: { motivo_anulacion: motivo } });
      showToast('Venta anulada y stock/deuda restaurados.', 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const entregarWeb = async (p) => {
    try {
      await apiRequest(`/web/pedidos/${p.id}/entregar`, {
        method: 'POST',
        body: {
          pago_verificado: Boolean(checkedWebIds[p.id]),
          metodo_pago_real: p.metodo_pago_previsto === 'YAPE_CASA' ? 'Yape' : 'Efectivo',
        },
      });
      showToast(`Pedido ${p.codigo_pedido} confirmado y entregado.`, 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
      cargar();
    }
  };

  const pctLocal = totalGeneral > 0 ? Math.round((totalLocal / totalGeneral) * 100) : 0;
  const pctWeb = totalGeneral > 0 ? 100 - pctLocal : 0;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* Selector de Canal: General | Local (POS) | Sitio Web */}
      <div className="card" style={{ padding: '0.85rem 1rem' }}>
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div className="pills-row">
            <button type="button" className={`pill-btn ${tab === 'general' ? 'active' : ''}`} onClick={() => setTab('general')}>
              📊 General (Gráficas Totales)
            </button>
            <button type="button" className={`pill-btn ${tab === 'local' ? 'active' : ''}`} onClick={() => setTab('local')}>
              🏪 Ventas Local POS ({ventasLocal.length})
            </button>
            <button type="button" className={`pill-btn ${tab === 'web' ? 'active' : ''}`} onClick={() => setTab('web')}>
              🌐 Ventas Sitio Web ({pedidosWeb.length})
            </button>
          </div>
          <Button variant="secondary" onClick={cargar}>Actualizar Datos</Button>
        </div>
      </div>

      {/* ================= TAB 1: GENERAL Y GRÁFICAS ================= */}
      {tab === 'general' && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card success">
              <div className="kpi-label">Ventas Totales Consolidadas</div>
              <div className="kpi-value">S/ {totalGeneral.toFixed(2)}</div>
              <div className="kpi-sub">{totalOperaciones} ventas completadas (Local + Web)</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Ventas Local (Caja POS)</div>
              <div className="kpi-value">S/ {totalLocal.toFixed(2)}</div>
              <div className="kpi-sub">{ventasLocalActivas.length} boletas activas ({pctLocal}%)</div>
            </div>
            <div className="kpi-card gold">
              <div className="kpi-label">Ventas Sitio Web (Entregadas)</div>
              <div className="kpi-value">S/ {totalWeb.toFixed(2)}</div>
              <div className="kpi-sub">{ventasWebConfirmadas.length} pedidos completados ({pctWeb}%)</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Ticket Promedio General</div>
              <div className="kpi-value">S/ {ticketPromedio.toFixed(2)}</div>
              <div className="kpi-sub">Promedio por operación efectiva</div>
            </div>
          </div>

          {/* Gráfica de Barras de Ventas Totales por Día (Local + Web) */}
          <div className="card">
            <div className="section-header">
              <div>
                <h3>Gráfica de Ventas Totales por Día (Local vs. Sitio Web)</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  Comparativa diaria consolidada de ingresos efectivos
                </p>
              </div>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.82rem', fontWeight: 700 }}>
                <span style={{ color: 'var(--color-primary)' }}>■ Local (POS)</span>
                <span style={{ color: 'var(--color-gold)' }}>■ Sitio Web</span>
              </div>
            </div>

            {serieDiaria.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', padding: '1.5rem 0', textAlign: 'center' }}>
                Registra ventas en Caja o completa pedidos web para visualizar la gráfica diaria.
              </p>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '1rem',
                  height: '240px',
                  padding: '1.5rem 0.5rem 0.5rem',
                  borderBottom: '2px solid var(--color-border)',
                  overflowX: 'auto',
                }}
              >
                {serieDiaria.map((d) => {
                  const totalDia = d.local + d.web;
                  const hLocal = Math.round((d.local / maxDiario) * 165);
                  const hWeb = Math.round((d.web / maxDiario) * 165);
                  return (
                    <div
                      key={d.fecha}
                      style={{
                        flex: '1 0 72px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-accent-text)' }}>
                        S/ {totalDia.toFixed(2)}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '165px' }}>
                        <div
                          title={`Local: S/ ${d.local.toFixed(2)}`}
                          style={{
                            width: '24px',
                            height: `${Math.max(4, hLocal)}px`,
                            background: 'var(--color-primary)',
                            borderRadius: '4px 4px 0 0',
                          }}
                        />
                        <div
                          title={`Web: S/ ${d.web.toFixed(2)}`}
                          style={{
                            width: '24px',
                            height: `${Math.max(d.web > 0 ? 4 : 0, hWeb)}px`,
                            background: 'var(--color-gold)',
                            borderRadius: '4px 4px 0 0',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                        {d.fecha.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="two-col-grid">
            <div className="card">
              <h3 style={{ marginBottom: '0.75rem' }}>Participación por Canal</h3>
              <div style={{ display: 'grid', gap: '0.85rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                    <strong>🏪 Tienda Física (Local POS)</strong>
                    <span>S/ {totalLocal.toFixed(2)} ({pctLocal}%)</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pctLocal}%` }} />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                    <strong>🌐 Tienda Online (Sitio Web)</strong>
                    <span>S/ {totalWeb.toFixed(2)} ({pctWeb}%)</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pctWeb}%`, background: 'var(--color-gold)' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '0.75rem' }}>Ventas Local por Método de Pago</h3>
              <div style={{ display: 'grid', gap: '0.65rem' }}>
                {porMetodo.map(([metodo, monto]) => {
                  const pct = totalLocal > 0 ? Math.round((monto / totalLocal) * 100) : 0;
                  return (
                    <div key={metodo}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                        <strong>{metodo}</strong>
                        <span>S/ {monto.toFixed(2)} ({pct}%)</span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= TAB 2: VENTAS LOCAL (POS) ================= */}
      {tab === 'local' && (
        <div className="card">
          <div className="section-header">
            <h3>Historial de Ventas Presenciales (Caja Local POS)</h3>
            <select className="field-input" style={{ maxWidth: '210px' }} value={filtroMetodo} onChange={(e) => setFiltroMetodo(e.target.value)}>
              <option value="TODOS">Todos los métodos</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Billetera Digital">Yape / Plin</option>
              <option value="Mixto">Mixto</option>
              <option value="Crédito">Fiado (Crédito)</option>
            </select>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Boleta</th><th>Fecha / Hora</th><th>Cajero</th><th>Cliente</th><th>Método</th><th>Total</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {ventasLocal
                .filter((v) => filtroMetodo === 'TODOS' || v.metodo_pago === filtroMetodo)
                .map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.numero_boleta}</strong></td>
                    <td>{new Date(v.fecha).toLocaleString('es-PE')}</td>
                    <td>{v.usuario?.username || '—'}</td>
                    <td>{v.cliente?.nombre_completo || 'Público General'}</td>
                    <td><Badge tone="info">{v.metodo_pago}</Badge></td>
                    <td><strong>S/ {Number(v.total).toFixed(2)}</strong></td>
                    <td><Badge tone={v.estado === 'Activa' ? 'success' : 'danger'}>{v.estado}</Badge></td>
                    <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <Button variant="secondary" onClick={() => abrirBoleta(v)}>Ver Boleta</Button>
                      {v.estado === 'Activa' && (
                        <Button variant="danger" onClick={() => anularVenta(v.id)}>Anular</Button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= TAB 3: VENTAS SITIO WEB ================= */}
      {tab === 'web' && (
        <div className="card">
          <div className="section-header">
            <h3>Ventas y Pedidos del Sitio Web</h3>
            <select className="field-input" style={{ maxWidth: '230px' }} value={filtroEstadoWeb} onChange={(e) => setFiltroEstadoWeb(e.target.value)}>
              <option value="TODOS">Todos los estados</option>
              <option value="PENDIENTE">Pendientes</option>
              <option value="PAGADO_Y_ENTREGADO">Pagado y Entregado</option>
              <option value="CON_FALTANTE_LOCAL">Con Faltante Local</option>
            </select>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Modalidad / Pago</th><th>Productos</th><th>Total</th><th>Estado</th><th>Acción</th></tr>
            </thead>
            <tbody>
              {pedidosWeb
                .filter((p) => filtroEstadoWeb === 'TODOS' || p.estado === filtroEstadoWeb)
                .map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.codigo_pedido}</strong></td>
                    <td>{new Date(p.fecha_pedido).toLocaleString('es-PE')}</td>
                    <td>
                      <strong>{p.cliente_nombre}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{p.cliente_telefono}</div>
                    </td>
                    <td>{p.modalidad_entrega}<br /><small>{p.metodo_pago_previsto}</small></td>
                    <td style={{ fontSize: '0.82rem' }}>
                      {(p.detalles || []).map((d) => `${Number(d.cantidad)}× ${d.producto?.nombre}`).join(', ')}
                    </td>
                    <td><strong>S/ {Number(p.total).toFixed(2)}</strong></td>
                    <td>
                      <Badge tone={p.estado === 'PAGADO_Y_ENTREGADO' ? 'success' : p.estado === 'CON_FALTANTE_LOCAL' ? 'danger' : 'warning'}>
                        {p.estado}
                      </Badge>
                    </td>
                    <td>
                      {p.estado !== 'PAGADO_Y_ENTREGADO' ? (
                        <div style={{ display: 'grid', gap: '0.3rem' }}>
                          <label style={{ fontSize: '0.75rem', display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              checked={Boolean(checkedWebIds[p.id])}
                              onChange={(e) => setCheckedWebIds((prev) => ({ ...prev, [p.id]: e.target.checked }))}
                            />
                            Pago OK
                          </label>
                          <Button disabled={!checkedWebIds[p.id]} onClick={() => entregarWeb(p)}>
                            Entregar
                          </Button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-success)', fontWeight: 700 }}>Completado</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <ReceiptPreviewModal receipt={boletaModal} onClose={() => setBoletaModal(null)} />
    </div>
  );
}
