import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AuditDiffViewer } from '../components/gerencia/AuditDiffViewer';
import { Button } from '../components/common/Button';

const MODULOS = [
  { id: '', label: 'Todos los módulos' },
  { id: 'ventas', label: '🧾 Ventas POS' },
  { id: 'pedidos_web', label: '🌐 Pedidos Web' },
  { id: 'productos', label: '📦 Productos' },
  { id: 'ofertas', label: '🏷️ Ofertas' },
  { id: 'clientes', label: '🤝 Clientes y Fiados' },
  { id: 'abonos_credito', label: '💵 Abonos de Crédito' },
  { id: 'ajustes_inventario', label: '⚖️ Ajustes de Stock' },
  { id: 'compras', label: '🚚 Compras' },
  { id: 'proveedores', label: '🏢 Proveedores' },
  { id: 'turnos_caja', label: '🖥️ Turnos de Caja' },
  { id: 'usuarios', label: '👤 Usuarios' },
];

export function AuditPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [tablaFiltro, setTablaFiltro] = useState('');
  const [accionFiltro, setAccionFiltro] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest(`/auditoria${tablaFiltro ? `?tabla=${tablaFiltro}` : ''}`);
      setLogs(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [tablaFiltro, showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return logs.filter((l) => {
      const okAcc = !accionFiltro || l.accion === accionFiltro;
      const okQ =
        !q ||
        (l.descripcion || '').toLowerCase().includes(q) ||
        (l.usuario?.username || '').toLowerCase().includes(q) ||
        (l.tabla || '').toLowerCase().includes(q);
      return okAcc && okQ;
    });
  }, [logs, accionFiltro, busqueda]);

  const totalInserts = filtrados.filter((l) => l.accion === 'INSERT').length;
  const totalUpdates = filtrados.filter((l) => l.accion === 'UPDATE').length;
  const usuariosUnicos = new Set(filtrados.map((l) => l.usuario?.username || 'Sistema')).size;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Eventos Registrados</div>
          <div className="kpi-value">{filtrados.length}</div>
          <div className="kpi-sub">Historial inmutable (Solo lectura)</div>
        </div>
        <div className="kpi-card success">
          <div className="kpi-label">Nuevos Registros</div>
          <div className="kpi-value">{totalInserts}</div>
          <div className="kpi-sub">Ventas, compras, ofertas y altas</div>
        </div>
        <div className="kpi-card gold">
          <div className="kpi-label">Modificaciones / Anulaciones</div>
          <div className="kpi-value">{totalUpdates}</div>
          <div className="kpi-sub">Cambios de stock, precios o estados</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Usuarios Auditados</div>
          <div className="kpi-value">{usuariosUnicos}</div>
          <div className="kpi-sub">Responsables con actividad</div>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <div>
            <h3>Historial de Auditoría Legible</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Cada evento muestra quién realizó la acción y qué valor cambió de forma clara.
            </p>
          </div>
          <Button variant="secondary" onClick={cargar}>Actualizar</Button>
        </div>

        <div className="form-grid" style={{ marginBottom: '1rem' }}>
          <input
            className="field-input"
            placeholder="🔍 Buscar por usuario, boleta o descripción..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <select className="field-input" value={tablaFiltro} onChange={(e) => setTablaFiltro(e.target.value)}>
            {MODULOS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
          <select className="field-input" value={accionFiltro} onChange={(e) => setAccionFiltro(e.target.value)}>
            <option value="">Todas las acciones</option>
            <option value="INSERT">Solo Nuevos Registros</option>
            <option value="UPDATE">Solo Modificaciones / Anulaciones</option>
          </select>
        </div>

        <AuditDiffViewer logs={filtrados} />
      </div>
    </div>
  );
}
