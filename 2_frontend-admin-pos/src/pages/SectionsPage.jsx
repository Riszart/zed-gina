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
  const [areas, setAreas] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [nombre, setNombre] = useState('');

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/secciones?incluir_inactivos=1');
      setAreas(res.data || []);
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
        showToast('Área de Tienda actualizada en Categorías, Caja POS y Tienda Web.', 'success');
      } else {
        await apiRequest('/secciones', { method: 'POST', body: { nombre } });
        showToast('Nueva Área de Tienda creada. Ahora puedes asignarle categorías en el módulo Categorías.', 'success');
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
      showToast('Estado del Área de Tienda actualizado.', 'info');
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
            <h3>Áreas de Tienda ({areas.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Son los departamentos principales de tu bodega (ej. Minimarket, Licorería, Librería, Ferretería). Agrupan a las categorías y aparecen en el menú superior de la Tienda Web y en la Caja POS.
            </p>
          </div>
          <Button onClick={abrirNueva}>+ Nueva Área de Tienda</Button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Área de Tienda</th>
              <th>Categorías Agrupadas</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {areas.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.nombre}</strong></td>
                <td>{u.categorias_count ?? 0} categorías</td>
                <td>
                  <Badge tone={u.activo ? 'success' : 'danger'}>
                    {u.activo ? 'Activa' : 'Baja'}
                  </Badge>
                </td>
                <td style={{ whiteSpace: "nowrap" }}><div className="table-actions-row">
                  <Button variant="secondary" className="btn-compact" onClick={() => abrirEditar(u)}>✏️ Editar</Button>
                  <Button className="btn-compact" variant={u.activo ? 'danger' : 'primary'} onClick={() => toggleActivo(u.id)}>
                    {u.activo ? 'Baja' : 'Activar'}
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
        title={editingId ? 'Modificar Área de Tienda' : 'Registrar Nueva Área de Tienda'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={guardar} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input
            label="Nombre del Área de Tienda *"
            placeholder="Ej: Heladería, Ferretería, Panadería, Mascotas..."
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            Esta área se guardará de forma independiente en la tabla <strong>unidades_negocio</strong> (sin crear categorías automáticas). Luego podrás crear sus categorías en el módulo <strong>Categorías</strong>.
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit">{editingId ? 'Guardar Cambios' : 'Crear Área de Tienda'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
