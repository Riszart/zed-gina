import { useState } from 'react';
import { apiRequest } from '../../api/client';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

export function PasswordForm({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { username, password },
      });
      onSuccess(res.token, res.usuario);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
      <Input
        id="adm-user"
        label="Usuario (Dueño / Administrador)"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <Input
        id="adm-pass"
        type="password"
        label="Contraseña"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <p style={{ color: 'var(--color-danger)', fontSize: '0.88rem' }}>{error}</p>}
      <Button type="submit" block disabled={loading}>
        {loading ? 'Autenticando...' : 'Iniciar Sesión'}
      </Button>
    </form>
  );
}
