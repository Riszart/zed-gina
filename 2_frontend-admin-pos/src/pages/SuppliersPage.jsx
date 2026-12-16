import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

const EMPTY_PROV = {
  nombre_empresa: '',
  contacto: '',
  telefono: '',
  canal_pedido: 'VISITADOR',
  dia_visita_reparto: '',
};

export function SuppliersPage() {
  const { showToast } = useToast();
  const [proveedores, setProveedores] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [provForm, setProvForm] = useState(EMPTY_PROV);

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/proveedores?incluir_inactivos=1');
      setProveedores(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirNuevo = () => {
    setEditingId(null);
    setProvForm(EMPTY_PROV);
    setModalOpen(true);
  };

  const abrirEditar = (p) => {
    setEditingId(p.id);
    setProvForm({
      nombre_empresa: p.nombre_empresa || '',
      contacto: p.contacto || '',
      telefono: p.telefono || '',
      canal_pedido: p.canal_pedido || 'VISITADOR',
      dia_visita_reparto: p.dia_visita_reparto || '',
    });
    setModalOpen(true);
  };

  const guardarProveedor = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiRequest(`/proveedores/${editingId}`, { method: 'PUT', body: provForm });
        showToast('Proveedor actualizado correctamente.', 'success');
      } else {
        await apiRequest('/proveedores', { method: 'POST', body: provForm });
        showToast('Proveedor registrado correctamente.', 'success');
      }
      setModalOpen(false);
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleProveedor = async (id) => {
    try {
      await apiRequest(`/proveedores/${id}/activo`, { method: 'PATCH' });
      showToast('Estado lógico del proveedor actualizado.', 'info');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Directorio de Proveedores ({proveedores.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Gestiona preventistas, aplicaciones B2B y proveedores mayoristas.
            </p>
          </div>
          <Button onClick={abrirNuevo}>+ Nuevo Proveedor</Button>
        </div>

        <table className="data-table">
          <thead>
            <tr><th>Empresa</th><th>Contacto</th><th>Teléfono</th><th>Canal</th><th>Día Visita / Reparto</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {proveedores.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.nombre_empresa}</strong></td>
                <td>{p.contacto || '—'}</td>
                <td>{p.telefono || '—'}</td>
                <td><Badge tone="info">{p.canal_pedido}</Badge></td>
                <td>{p.dia_visita_reparto || '—'}</td>
                <td><Badge tone={p.activo ? 'success' : 'danger'}>{p.activo ? 'Activo' : 'Baja'}</Badge></td>
                <td style={{ whiteSpace: "nowrap" }}><div className="table-actions-row">
                  <Button variant="secondary" className="btn-compact" onClick={() => abrirEditar(p)}>✏️ Editar</Button>
                  <Button className="btn-compact" variant={p.activo ? 'danger' : 'primary'} onClick={() => toggleProveedor(p.id)}>
                    {p.activo ? 'Baja' : 'Activar'}
                  </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Modificar Proveedor' : 'Registrar Nuevo Proveedor'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={guardarProveedor} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input label="Empresa / Proveedor *" value={provForm.nombre_empresa} onChange={(e) => setProvForm({ ...provForm, nombre_empresa: e.target.value })} required />
          <Input label="Nombre de Contacto" value={provForm.contacto} onChange={(e) => setProvForm({ ...provForm, contacto: e.target.value })} />
          <Input label="Teléfono" value={provForm.telefono} onChange={(e) => setProvForm({ ...provForm, telefono: e.target.value })} />
          <div className="field-group">
            <label className="field-label">Canal de Pedido</label>
            <select className="field-input" value={provForm.canal_pedido} onChange={(e) => setProvForm({ ...provForm, canal_pedido: e.target.value })}>
              <option value="VISITADOR">VISITADOR (Preventista)</option>
              <option value="APP_B2B">APP_B2B (Aplicativo)</option>
              <option value="MAYORISTA">MAYORISTA (Compra Directa)</option>
            </select>
          </div>
          <Input label="Día de Visita / Reparto" placeholder="Ej: Lunes y Jueves" value={provForm.dia_visita_reparto} onChange={(e) => setProvForm({ ...provForm, dia_visita_reparto: e.target.value })} />
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit">{editingId ? 'Guardar Cambios' : 'Registrar Proveedor'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
