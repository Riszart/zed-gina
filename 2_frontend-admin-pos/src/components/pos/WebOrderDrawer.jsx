import { useState } from 'react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { apiRequest } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export function WebOrderDrawer({ open, onClose, pedidos, onRefresh }) {
  const { showToast } = useToast();
  const [checkedIds, setCheckedIds] = useState({});
  const [busyId, setBusyId] = useState(null);

  const entregar = async (pedido) => {
    setBusyId(pedido.id);
    try {
      await apiRequest(`/web/pedidos/${pedido.id}/entregar`, {
        method: 'POST',
        body: {
          pago_verificado: Boolean(checkedIds[pedido.id]),
          metodo_pago_real: pedido.metodo_pago_previsto === 'YAPE_CASA' ? 'Yape' : 'Efectivo',
        },
      });
      showToast(`Pedido ${pedido.codigo_pedido} entregado y stock descontado.`, 'success');
      onRefresh();
    } catch (err) {
      if (err.status === 409) {
        showToast(`Faltante local: ${(err.payload?.faltantes || []).join(', ')}`, 'error');
        onRefresh();
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open={open} title="Bandeja de Pedidos Web (Prioridad Local)" onClose={onClose}>
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {pedidos.length === 0 && <p>No hay pedidos web registrados.</p>}
        {pedidos.map((p) => (
          <div key={p.id} className="card" style={{ padding: '0.75rem' }}>
            <div className="section-header" style={{ marginBottom: '0.35rem' }}>
              <strong>{p.codigo_pedido} — {p.cliente_nombre}</strong>
              <Badge
                tone={
                  p.estado === 'PAGADO_Y_ENTREGADO'
                    ? 'success'
                    : p.estado === 'CON_FALTANTE_LOCAL'
                    ? 'danger'
                    : 'warning'
                }
              >
                {p.estado}
              </Badge>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
              Tel: {p.cliente_telefono} | {p.modalidad_entrega} | Pago: {p.metodo_pago_previsto} | Total: <strong>S/ {Number(p.total).toFixed(2)}</strong>
            </div>
            <ul style={{ margin: '0.4rem 0 0.5rem 1.1rem', fontSize: '0.84rem' }}>
              {(p.detalles || []).map((d) => (
                <li key={d.id}>
                  {d.cantidad} × {d.producto?.nombre} (S/ {Number(d.subtotal).toFixed(2)})
                  {!d.disponible_local && ' [AGOTADO EN LOCAL]'}
                </li>
              ))}
            </ul>
            {p.estado !== 'PAGADO_Y_ENTREGADO' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(checkedIds[p.id])}
                    onChange={(e) => setCheckedIds((prev) => ({ ...prev, [p.id]: e.target.checked }))}
                  />
                  Pago verificado en caja/Yape
                </label>
                <Button
                  disabled={busyId === p.id || !checkedIds[p.id]}
                  onClick={() => entregar(p)}
                >
                  Marcar Pagado y Entregado
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
