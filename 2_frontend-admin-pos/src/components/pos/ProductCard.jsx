import './ProductCard.css';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export function ProductCard({ producto, onAdd }) {
  const oferta = producto.ofertas_vigentes?.[0];
  const bajoStock = Number(producto.stock) <= Number(producto.stock_minimo);

  return (
    <div className="prod-card">
      <div>
        <div className="prod-card-title">{producto.nombre}</div>
        <div className="prod-card-meta">
          Stock: <strong>{Number(producto.stock).toFixed(producto.tipo_unidad === 'Kilogramo' ? 3 : 0)}</strong>{' '}
          {producto.tipo_unidad === 'Kilogramo' ? 'kg' : 'u.'}
        </div>
        <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
          {oferta && <Badge tone="success">OFERTA S/ {Number(oferta.precio_oferta).toFixed(2)}</Badge>}
          {bajoStock && <Badge tone="danger">Stock Bajo</Badge>}
        </div>
      </div>

      <div>
        <div className="prod-card-price">
          S/ {Number(producto.precio_venta).toFixed(2)} / {producto.tipo_unidad === 'Kilogramo' ? 'Kg' : 'Und'}
        </div>
        <div style={{ marginTop: '0.45rem', display: 'grid', gap: '0.35rem' }}>
          <Button
            block
            disabled={Number(producto.stock) <= 0}
            onClick={() => onAdd(producto, null, producto.tipo_unidad === 'Kilogramo' ? 0.5 : 1)}
          >
            + Agregar {producto.tipo_unidad === 'Kilogramo' ? '(0.500 kg)' : '(1 u.)'}
          </Button>
          {producto.presentaciones?.length > 0 && (
            <div className="prod-pres-list">
              {producto.presentaciones.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="prod-pres-btn"
                  onClick={() => onAdd(producto, p, 1)}
                >
                  {p.nombre_presentacion} (S/ {Number(p.precio_venta).toFixed(2)})
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
