import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export function PurchasesPage() {
  const { showToast } = useToast();
  const [proveedores, setProveedores] = useState([]);
  const [compras, setCompras] = useState([]);
  const [productos, setProductos] = useState([]);
  const [detalleAbiertoId, setDetalleAbiertoId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [compraForm, setCompraForm] = useState({
    id_proveedor: '',
    numero_comprobante: '',
    fecha_entrega: new Date().toISOString().slice(0, 10),
    metodo_pago: 'Efectivo',
  });

  const [linea, setLinea] = useState({
    id_producto: '',
    cantidad: '1',
    costo_unitario: '',
    fecha_vencimiento: '',
    codigo_lote: '',
  });

  const [itemsCompra, setItemsCompra] = useState([]);

  const cargar = useCallback(async () => {
    try {
      const [provRes, compRes, prodRes] = await Promise.all([
        apiRequest('/proveedores'),
        apiRequest('/compras'),
        apiRequest('/productos'),
      ]);
      setProveedores(provRes.data || []);
      setCompras(compRes.data || []);
      setProductos(prodRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const agregarItem = () => {
    if (!linea.id_producto || !linea.cantidad || !linea.costo_unitario) {
      showToast('Completa producto, cantidad y costo unitario.', 'error');
      return;
    }
    const prod = productos.find((p) => String(p.id) === String(linea.id_producto));
    setItemsCompra((prev) => [
      ...prev,
      {
        id_producto: Number(linea.id_producto),
        nombre: prod ? prod.nombre : `#${linea.id_producto}`,
        cantidad: Number(linea.cantidad),
        costo_unitario: Number(linea.costo_unitario),
        fecha_vencimiento: linea.fecha_vencimiento || null,
        codigo_lote: linea.codigo_lote || null,
      },
    ]);
    setLinea({ id_producto: '', cantidad: '1', costo_unitario: '', fecha_vencimiento: '', codigo_lote: '' });
  };

  const quitarItem = (idx) => {
    setItemsCompra((prev) => prev.filter((_, i) => i !== idx));
  };

  const registrarCompra = async (e) => {
    e.preventDefault();
    if (!compraForm.id_proveedor || itemsCompra.length === 0) {
      showToast('Selecciona un proveedor y agrega al menos un producto.', 'error');
      return;
    }
    try {
      await apiRequest('/compras', {
        method: 'POST',
        body: {
          ...compraForm,
          id_proveedor: Number(compraForm.id_proveedor),
          items: itemsCompra.map(({ id_producto, cantidad, costo_unitario, fecha_vencimiento, codigo_lote }) => ({
            id_producto,
            cantidad,
            costo_unitario,
            fecha_vencimiento,
            codigo_lote,
          })),
        },
      });
      showToast('Compra registrada: stock, costo y lotes FEFO actualizados.', 'success');
      setItemsCompra([]);
      setCompraForm((f) => ({ ...f, numero_comprobante: '' }));
      setModalOpen(false);
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const totalCompra = itemsCompra.reduce((acc, i) => acc + i.cantidad * i.costo_unitario, 0);

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Historial de Compras Registradas ({compras.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Cada compra suma stock, actualiza el costo de reposición y registra lotes FEFO automáticamente.
            </p>
          </div>
          <Button onClick={() => setModalOpen(true)}>+ Nueva Compra</Button>
        </div>

        <table className="data-table">
          <thead>
            <tr><th>Fecha</th><th>Proveedor</th><th>Comprobante</th><th>Pago</th><th>Entrega</th><th>Total</th><th>Detalle</th></tr>
          </thead>
          <tbody>
            {compras.map((c) => (
              <tr key={c.id}>
                <td>{new Date(c.fecha).toLocaleString('es-PE')}</td>
                <td><strong>{c.proveedor?.nombre_empresa}</strong></td>
                <td>{c.numero_comprobante || '—'}</td>
                <td><Badge tone="info">{c.metodo_pago}</Badge></td>
                <td>{c.fecha_entrega || '—'}</td>
                <td><strong>S/ {Number(c.total).toFixed(2)}</strong></td>
                <td>
                  <Button
                    variant="secondary"
                    onClick={() => setDetalleAbiertoId(detalleAbiertoId === c.id ? null : c.id)}
                  >
                    {detalleAbiertoId === c.id ? 'Ocultar' : 'Ver ítems'}
                  </Button>
                </td>
              </tr>
            ))}
            {compras.length === 0 && <tr><td colSpan={7}>Aún no hay compras registradas.</td></tr>}
          </tbody>
        </table>

        {detalleAbiertoId && (() => {
          const compra = compras.find((x) => x.id === detalleAbiertoId);
          if (!compra) return null;
          return (
            <div className="card" style={{ marginTop: '0.85rem', background: 'var(--color-primary-light)' }}>
              <h4 style={{ marginBottom: '0.5rem' }}>
                Ítems de la Compra #{compra.id} — {compra.proveedor?.nombre_empresa}
              </h4>
              <table className="data-table">
                <thead><tr><th>Producto</th><th>Cantidad</th><th>Costo Unit.</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {(compra.detalles || []).map((d) => (
                    <tr key={d.id}>
                      <td>{d.producto?.nombre}</td>
                      <td>{Number(d.cantidad).toFixed(2)}</td>
                      <td>S/ {Number(d.costo_unitario).toFixed(2)}</td>
                      <td><strong>S/ {Number(d.subtotal).toFixed(2)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      {/* Ventana Emergente para Registrar Nueva Compra */}
      <Modal open={modalOpen} size="lg" title="Registrar Nueva Compra a Proveedor" onClose={() => setModalOpen(false)}>
        <form onSubmit={registrarCompra} style={{ display: 'grid', gap: '0.9rem' }}>
          <div className="form-grid">
            <div className="field-group">
              <label className="field-label">Proveedor *</label>
              <select
                className="field-input"
                value={compraForm.id_proveedor}
                onChange={(e) => setCompraForm({ ...compraForm, id_proveedor: e.target.value })}
                required
              >
                <option value="">-- Seleccionar proveedor --</option>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_empresa} ({p.canal_pedido})
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="N° Comprobante / Guía"
              placeholder="Ej: F001-00451"
              value={compraForm.numero_comprobante}
              onChange={(e) => setCompraForm({ ...compraForm, numero_comprobante: e.target.value })}
            />
            <Input
              type="date"
              label="Fecha de Entrega"
              value={compraForm.fecha_entrega}
              onChange={(e) => setCompraForm({ ...compraForm, fecha_entrega: e.target.value })}
            />
            <div className="field-group">
              <label className="field-label">Método de Pago</label>
              <select
                className="field-input"
                value={compraForm.metodo_pago}
                onChange={(e) => setCompraForm({ ...compraForm, metodo_pago: e.target.value })}
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Billetera Digital">Billetera Digital</option>
                <option value="Crédito">Crédito</option>
              </select>
            </div>
          </div>

          <div className="form-grid" style={{ background: 'var(--color-bg)', padding: '0.8rem', borderRadius: '8px' }}>
            <div className="field-group">
              <label className="field-label">Producto</label>
              <select
                className="field-input"
                value={linea.id_producto}
                onChange={(e) => {
                  const prod = productos.find((p) => String(p.id) === e.target.value);
                  setLinea({
                    ...linea,
                    id_producto: e.target.value,
                    costo_unitario: prod ? String(prod.precio_costo) : '',
                  });
                }}
              >
                <option value="">-- Seleccionar producto --</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} (Stock: {Number(p.stock).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>
            <Input type="number" step="0.001" label="Cantidad" value={linea.cantidad} onChange={(e) => setLinea({ ...linea, cantidad: e.target.value })} />
            <Input type="number" step="0.01" label="Costo Unitario (S/)" value={linea.costo_unitario} onChange={(e) => setLinea({ ...linea, costo_unitario: e.target.value })} />
            <Input type="date" label="Vencimiento Lote (opcional)" value={linea.fecha_vencimiento} onChange={(e) => setLinea({ ...linea, fecha_vencimiento: e.target.value })} />
            <div style={{ alignSelf: 'end' }}>
              <Button type="button" variant="secondary" block onClick={agregarItem}>+ Agregar Ítem</Button>
            </div>
          </div>

          {itemsCompra.length > 0 && (
            <table className="data-table">
              <thead>
                <tr><th>Producto</th><th>Cantidad</th><th>Costo Unit.</th><th>Vencimiento</th><th>Subtotal</th><th></th></tr>
              </thead>
              <tbody>
                {itemsCompra.map((it, idx) => (
                  <tr key={idx}>
                    <td>{it.nombre}</td>
                    <td>{it.cantidad}</td>
                    <td>S/ {it.costo_unitario.toFixed(2)}</td>
                    <td>{it.fecha_vencimiento || '—'}</td>
                    <td><strong>S/ {(it.cantidad * it.costo_unitario).toFixed(2)}</strong></td>
                    <td><Button type="button" variant="danger" onClick={() => quitarItem(idx)}>Quitar</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="section-header" style={{ marginBottom: 0 }}>
            <strong>Total de la Compra: S/ {totalCompra.toFixed(2)}</strong>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={itemsCompra.length === 0}>Guardar Compra e Ingresar Stock</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
