import './CartItemRow.css';
import { UnitWeightSelector } from './UnitWeightSelector';
import { Badge } from '../common/Badge';

export function CartItemRow({ item, onChangeQty, onRemove }) {
  return (
    <div className="cart-row">
      <div>
        <div className="cart-row-name">
          {item.nombre} {item.tiene_oferta && <Badge tone="success">OFERTA</Badge>}
        </div>
        <div className="cart-row-sub">
          {item.presentacion_nombre} × S/ {item.precio_unitario.toFixed(2)}
        </div>
      </div>
      <UnitWeightSelector
        tipoUnidad={item.id_presentacion ? 'Unidad' : item.tipo_unidad}
        value={item.cantidad}
        onChange={(v) => onChangeQty(item.key, v)}
      />
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontWeight: 700 }}>S/ {(item.precio_unitario * item.cantidad).toFixed(2)}</div>
        <button
          type="button"
          onClick={() => onRemove(item.key)}
          style={{ border: 'none', background: 'none', color: 'var(--color-danger)', fontSize: '0.78rem' }}
        >
          Quitar
        </button>
      </div>
    </div>
  );
}
