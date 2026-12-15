import { useState } from 'react';
import { apiRequest } from '../../api/client';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

export function SetupOwnerForm({ onSuccess }) {
  const [username, setUsername] = useState('dueno_gina');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/auth/setup-dueno', {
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
      <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
        Primer arranque detectado (RF-02). Crea la cuenta del <strong>Dueño / Propietario</strong>.
      </p>
      <Input
        id="setup-user"
        label="Usuario Dueño"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <Input
        id="setup-pass"
        type="password"
        label="Contraseña (mín. 6 caracteres)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={6}
        required
      />
      <Input
        id="setup-confirm"
        type="password"
        label="Confirmar Contraseña"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        required
      />
      {error && <p style={{ color: 'var(--color-danger)', fontSize: '0.88rem' }}>{error}</p>}
      <Button type="submit" block disabled={loading}>
        {loading ? 'Creando Dueño...' : 'Completar Configuración Inicial'}
      </Button>
    </form>
  );
}
