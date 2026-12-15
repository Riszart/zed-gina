import { useState } from 'react';
import { useOrderTracker } from '../hooks/useOrderTracker';
import { OrderStatusCard } from '../components/tracking/OrderStatusCard.pug.jsx';

export function OrderConfirmationPage({ initialOrder }) {
  const { order, error, loading, track } = useOrderTracker();
  const [codigo, setCodigo] = useState(initialOrder?.codigo_pedido || '');

  const currentOrder = order || initialOrder;

  const submit = (e) => {
    e.preventDefault();
    if (codigo.trim()) track(codigo);
  };

  return (
    <div className="ml-container">
      <form onSubmit={submit} className="tracking-search">
        <input
          placeholder="Ingresa tu código de pedido (Ej: WEB-0001)"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Buscando...' : 'Consultar estado'}
        </button>
      </form>
      {error && <p style={{ textAlign: 'center', color: '#c62828', fontWeight: 700, marginBottom: '1rem' }}>{error}</p>}
      <OrderStatusCard order={currentOrder} />
    </div>
  );
}
