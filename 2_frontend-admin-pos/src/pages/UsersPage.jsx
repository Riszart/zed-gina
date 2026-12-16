import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

const EMPTY_USER = { username: '', rol: 'Cajero', password: '', pin: '' };

export function UsersPage() {
  const { showToast } = useToast();
  const [usuarios, setUsuarios] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState(EMPTY_USER);

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/usuarios');
      setUsuarios(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirNuevo = () => {
    setEditingUser(null);
    setUserForm(EMPTY_USER);
    setModalOpen(true);
  };

  const abrirEditar = (u) => {
    setEditingUser(u);
    setUserForm({ username: u.username, rol: u.rol, password: '', pin: '' });
    setModalOpen(true);
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await apiRequest(`/usuarios/${editingUser.id}`, {
          method: 'PUT',
          body: {
            rol: userForm.rol,
            password: userForm.rol === 'Cajero' ? null : (userForm.password || null),
            pin: userForm.rol === 'Cajero' ? (userForm.pin || null) : null,
          },
        });
        showToast('Usuario actualizado correctamente.', 'success');
      } else {
        await apiRequest('/usuarios', {
          method: 'POST',
          body: {
            username: userForm.username,
            rol: userForm.rol,
            password: userForm.rol === 'Cajero' ? null : userForm.password,
            pin: userForm.rol === 'Cajero' ? userForm.pin : null,
          },
        });
        showToast('Usuario registrado correctamente.', 'success');
      }
      setModalOpen(false);
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleUsuario = async (id) => {
    try {
      await apiRequest(`/usuarios/${id}/activo`, { method: 'PATCH' });
      showToast('Estado lógico de usuario actualizado.', 'info');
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
            <h3>Personal Registrado ({usuarios.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Gestión exclusiva del Dueño. Cajeros ingresan con PIN numérico cifrado; Dueño y Admin con contraseña.
            </p>
          </div>
          <Button onClick={abrirNuevo}>+ Nuevo Usuario</Button>
        </div>

        <table className="data-table">
          <thead>
            <tr><th>Usuario</th><th>Rol</th><th>Método</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.username}</strong></td>
                <td><Badge tone={u.rol === 'Dueno' ? 'info' : u.rol === 'Administrador' ? 'warning' : 'success'}>{u.rol}</Badge></td>
                <td>{u.rol === 'Cajero' ? 'PIN Cifrado' : 'Contraseña'}</td>
                <td><Badge tone={u.activo ? 'success' : 'danger'}>{u.activo ? 'Activo' : 'Baja Lógica'}</Badge></td>
                <td style={{ whiteSpace: "nowrap" }}><div className="table-actions-row">
                  <Button variant="secondary" className="btn-compact" onClick={() => abrirEditar(u)}>✏️ Editar</Button>
                  <Button className="btn-compact" variant={u.activo ? 'danger' : 'primary'} onClick={() => toggleUsuario(u.id)}>
                    {u.activo ? 'Dar de Baja' : 'Reactivar'}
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
        title={editingUser ? `Modificar Usuario — ${editingUser.username}` : 'Registrar Nuevo Usuario'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={guardarUsuario} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input
            label="Username *"
            value={userForm.username}
            disabled={Boolean(editingUser)}
            onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
            required
          />
          <div className="field-group">
            <label className="field-label">Rol Asignado</label>
            <select className="field-input" value={userForm.rol} onChange={(e) => setUserForm({ ...userForm, rol: e.target.value })}>
              <option value="Cajero">Cajero (Acceso con PIN)</option>
              <option value="Administrador">Administrador (Contraseña)</option>
              <option value="Dueno">Dueño (Contraseña)</option>
            </select>
          </div>
          {userForm.rol === 'Cajero' ? (
            <Input
              label={editingUser ? 'Nuevo PIN Numérico (dejar vacío para mantener)' : 'PIN Numérico (4-6 dígitos) *'}
              value={userForm.pin}
              onChange={(e) => setUserForm({ ...userForm, pin: e.target.value })}
              required={!editingUser}
            />
          ) : (
            <Input
              type="password"
              label={editingUser ? 'Nueva Contraseña (dejar vacío para mantener)' : 'Contraseña (mín. 6) *'}
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              required={!editingUser}
            />
          )}
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit">{editingUser ? 'Guardar Cambios' : 'Registrar Usuario'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
