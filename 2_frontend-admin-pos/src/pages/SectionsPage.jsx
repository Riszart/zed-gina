import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { usePos } from '../context/PosContext';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export function SectionsPage() {
  const { showToast } = useToast();
  const { cargarDatosPos } = usePos();
  const [unidades, setUnidades] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [nombre, setNombre] = useState('');

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/secciones?incluir_inactivos=1');
      setUnidades(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirNueva = () => {
    setEditingId(null);
    setNombre('');
    setModalOpen(true);
  };

  const abrirEditar = (u) => {
    setEditingId(u.id);
    setNombre(u.nombre || '');
    setModalOpen(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiRequest(`/secciones/${editingId}`, { method: 'PUT', body: { nombre } });
        showToast('Unidad de Negocio actualizada en Categorías, Caja POS y Header de la Web.', 'success');
      } else {
        await apiRequest('/secciones', { method: 'POST', body: { nombre } });
        showToast('Nueva Unidad de Negocio creada y sincronizada en Categorías, Caja POS y Tienda Web.', 'success');
      }
      setModalOpen(false);
      cargar();
      cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActivo = async (id) => {
    try {
      await apiRequest(`/secciones/${id}/activo`, { method: 'PATCH' });
      showToast('Estado de la Unidad de Negocio actualizado.', 'info');
      cargar();
      cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Unidades de Negocio ({unidades.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Agrupan tus categorías y aparecen automáticamente en el menú superior (header) de la Tienda Web y en la Caja POS.
            </p>
          </div>
          <Button onClick={abrirNueva}>+ Nueva Unidad de Negocio</Button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Unidad de Negocio</th>
              <th>Categorías Agrupadas</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {unidades.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.nombre}</strong></td>
                <td>{u.categorias_count ?? 0} categorías</td>
                <td>
                  <Badge tone={u.activo ? 'success' : 'danger'}>
                    {u.activo ? 'Activa' : 'Baja'}
                  </Badge>
                </td>
                <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <Button variant="secondary" onClick={() => abrirEditar(u)}>✏️ Editar</Button>
                  <Button variant={u.activo ? 'danger' : 'primary'} onClick={() => toggleActivo(u.id)}>
                    {u.activo ? 'Baja' : 'Activar'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Modificar Unidad de Negocio' : 'Registrar Nueva Unidad de Negocio'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={guardar} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input
            label="Nombre de la Unidad de Negocio *"
            placeholder="Ej: Ferretería, Panadería, Mascotas, Limpieza..."
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            Al crearla, aparecerá en el header de la página web, en el selector de Unidad de Negocio al crear categorías y en la Caja POS.
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit">{editingId ? 'Guardar Cambios' : 'Crear Unidad de Negocio'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
