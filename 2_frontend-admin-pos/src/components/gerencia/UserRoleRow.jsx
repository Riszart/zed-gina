import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export function UserRoleRow({ usuario, onToggle }) {
  return (
    <tr>
      <td><strong>{usuario.username}</strong></td>
      <td><Badge tone={usuario.rol === 'Dueno' ? 'info' : usuario.rol === 'Administrador' ? 'warning' : 'success'}>{usuario.rol}</Badge></td>
      <td>{usuario.rol === 'Cajero' ? 'PIN Cifrado' : 'Contraseña'}</td>
      <td><Badge tone={usuario.activo ? 'success' : 'danger'}>{usuario.activo ? 'Activo' : 'Baja Lógica'}</Badge></td>
      <td>
        <Button variant="secondary" onClick={() => onToggle(usuario.id)}>
          {usuario.activo ? 'Dar de Baja' : 'Reactivar'}
        </Button>
      </td>
    </tr>
  );
}
