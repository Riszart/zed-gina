import { useState } from 'react';
import { webApi } from '../api/webClient';

export function useOrderTracker() {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const track = async (codigo) => {
    setError('');
    setLoading(true);
    try {
      const res = await webApi(`/web/pedidos/${encodeURIComponent(codigo.trim())}`);
      setOrder(res.data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { order, setOrder, error, loading, track };
}
