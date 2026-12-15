import { Input } from '../common/Input';

export function CashCalculator({ total, montoRecibido, onChangeRecibido }) {
  const recibido = Number(montoRecibido || 0);
  const vuelto = Math.max(0, recibido - total);
  return (
    <div style={{ display: 'grid', gap: '0.45rem', marginBottom: '0.6rem' }}>
      <Input
        id="cash-recibido"
        type="number"
        step="0.10"
        label="Efectivo Recibido (S/)"
        value={montoRecibido}
        onChange={(e) => onChangeRecibido(e.target.value)}
      />
      <div style={{ fontWeight: 700, color: 'var(--color-accent-text)' }}>
        Vuelto a entregar: S/ {vuelto.toFixed(2)}
      </div>
    </div>
  );
}
