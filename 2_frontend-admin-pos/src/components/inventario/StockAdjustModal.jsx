import { useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { apiRequest } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export function StockAdjustModal({ open, onClose, productos, onSaved }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    id_producto: '',
    tipo: 'Merma',
    cantidad: '1',
    motivo: '',
  });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/inventario/ajustes', { method: 'POST', body: form });
      showToast('Ajuste de inventario registrado y auditado.', 'success');
      onSaved();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Modal open={open} title="Registrar Ajuste de Inventario" onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'grid', gap: '0.75rem' }}>
        <div className="field-group">
          <label className="field-label">Producto</label>
          <select className="field-input" value={form.id_producto} onChange={(e) => setForm({ ...form, id_producto: e.target.value })} required>
            <option value="">-- Seleccionar --</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock})</option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Tipo de Ajuste</label>
          <select className="field-input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            {['Merma', 'Daño', 'Vencimiento', 'Conteo físico', 'Otro'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <Input type="number" step="0.001" label="Cantidad (negativo/positivo para conteo)" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} required />
        <Input label="Motivo obligatorio" value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} required />
        <Button type="submit" block>Guardar Ajuste</Button>
      </form>
    </Modal>
  );
}
