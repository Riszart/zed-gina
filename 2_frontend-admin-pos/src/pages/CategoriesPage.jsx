import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

const EMPTY_CAT = { unidad_negocio_id: '', nombre: '' };

export function CategoriesPage() {
  const { showToast } = useToast();
  const [categorias, setCategorias] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CAT);

  const cargar = useCallback(async () => {
    try {
      const [cRes, uRes] = await Promise.all([
        apiRequest('/categorias?incluir_inactivos=1'),
        apiRequest('/unidades-categorias'),
      ]);
      setCategorias(cRes.data || []);
      setUnidades(uRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirNueva = () => {
    setEditingId(null);
    setForm({ unidad_negocio_id: unidades[0]?.id ? String(unidades[0].id) : '', nombre: '' });
    setModalOpen(true);
  };

  const abrirEditar = (c) => {
    setEditingId(c.id);
    setForm({
      unidad_negocio_id: String(c.unidad_negocio_id || ''),
      nombre: c.nombre || '',
    });
    setModalOpen(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    try {
      const body = {
        unidad_negocio_id: Number(form.unidad_negocio_id),
        nombre: form.nombre.trim(),
      };
      if (editingId) {
        await apiRequest(`/categorias/${editingId}`, { method: 'PUT', body });
        showToast('Categoría actualizada correctamente.', 'success');
      } else {
        await apiRequest('/categorias', { method: 'POST', body });
        showToast('Nueva categoría creada y disponible en POS y Tienda Web.', 'success');
      }
      setModalOpen(false);
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActivo = async (id) => {
    try {
      await apiRequest(`/categorias/${id}/activo`, { method: 'PATCH' });
      showToast('Estado lógico de la categoría actualizado.', 'info');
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
            <h3>Categorías de Productos ({categorias.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Agrupa tus productos en categorías dentro de cada Área de Tienda (Minimarket, Licorería, Ferretería, etc.).
            </p>
          </div>
          <Button onClick={abrirNueva}>+ Nueva Categoría</Button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Categoría</th>
              <th>Área de Tienda</th>
              <th>Productos Asignados</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {categorias.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.nombre}</strong></td>
                <td><Badge tone="info">{c.unidad_negocio?.nombre || '—'}</Badge></td>
                <td>{c.productos_count ?? 0} productos</td>
                <td>
                  <Badge tone={c.activo ? 'success' : 'danger'}>
                    {c.activo ? 'Activa' : 'Baja'}
                  </Badge>
                </td>
                <td style={{ whiteSpace: "nowrap" }}><div className="table-actions-row">
                  <Button variant="secondary" className="btn-compact" onClick={() => abrirEditar(c)}>✏️ Editar</Button>
                  <Button className="btn-compact" variant={c.activo ? 'danger' : 'primary'} onClick={() => toggleActivo(c.id)}>
                    {c.activo ? 'Baja' : 'Activar'}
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
        title={editingId ? 'Modificar Categoría' : 'Registrar Nueva Categoría'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={guardar} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="field-group">
            <label className="field-label">Área de Tienda *</label>
            <select
              className="field-input"
              value={form.unidad_negocio_id}
              onChange={(e) => setForm({ ...form, unidad_negocio_id: e.target.value })}
              required
            >
              <option value="">-- Seleccionar --</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>{u.nombre}</option>
              ))}
            </select>
          </div>
          <Input
            label="Nombre de la Categoría *"
            placeholder="Ej: Limpieza, Embutidos, Panadería, Mascotas..."
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            required
          />
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit">{editingId ? 'Guardar Cambios' : 'Crear Categoría'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
