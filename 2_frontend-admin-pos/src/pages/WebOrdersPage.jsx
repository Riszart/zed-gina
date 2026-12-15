import { useState } from 'react';
import { usePos } from '../context/PosContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

export function WebOrdersPage() {
  const { pedidosWeb, cargarDatosPos } = usePos();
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
      showToast(`Pedido ${pedido.codigo_pedido} pagado y entregado.`, 'success');
      cargarDatosPos();
    } catch (err) {
      if (err.status === 409) {
        showToast(`Faltante local: ${(err.payload?.faltantes || []).join(', ')}`, 'error');
        cargarDatosPos();
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="section-header">
          <h3>Bandeja de Pedidos Online (Prioridad de Stock Local)</h3>
          <Button variant="secondary" onClick={cargarDatosPos}>Actualizar Bandeja</Button>
        </div>
        {pedidosWeb.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)' }}>No hay pedidos online registrados todavía.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {pedidosWeb.map((p) => (
              <div key={p.id} className="card" style={{ background: 'var(--color-bg)', padding: '0.9rem' }}>
                <div className="section-header" style={{ marginBottom: '0.4rem' }}>
                  <div>
                    <strong>{p.codigo_pedido}</strong> — {p.cliente_nombre} ({p.cliente_telefono})
                  </div>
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
                <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: '0.45rem' }}>
                  Entrega: <strong>{p.modalidad_entrega}</strong> · Pago previsto: <strong>{p.metodo_pago_previsto}</strong> · Total:{' '}
                  <strong>S/ {Number(p.total).toFixed(2)}</strong>
                </div>
                <ul style={{ marginLeft: '1.2rem', fontSize: '0.84rem', marginBottom: '0.6rem' }}>
                  {(p.detalles || []).map((d) => (
                    <li key={d.id}>
                      {d.cantidad} × {d.producto?.nombre} (S/ {Number(d.subtotal).toFixed(2)})
                      {!d.disponible_local && <strong style={{ color: 'var(--color-danger)' }}> [AGOTADO EN LOCAL]</strong>}
                    </li>
                  ))}
                </ul>
                {p.estado !== 'PAGADO_Y_ENTREGADO' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.86rem' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(checkedIds[p.id])}
                        onChange={(e) => setCheckedIds((prev) => ({ ...prev, [p.id]: e.target.checked }))}
                      />
                      Confirmo que el pago fue verificado en caja / Yape
                    </label>
                    <Button disabled={busyId === p.id || !checkedIds[p.id]} onClick={() => entregar(p)}>
                      Confirmar Pago y Entregar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
