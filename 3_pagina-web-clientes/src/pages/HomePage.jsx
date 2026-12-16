import { useEffect, useState } from 'react';
import { webApi } from '../api/webClient';
import { HeroCarousel } from '../components/catalog/HeroCarousel.pug.jsx';
import { OfferBanner } from '../components/catalog/OfferBanner.pug.jsx';
import { ProductTile } from '../components/catalog/ProductTile.pug.jsx';

export function HomePage({
  carruselSlides,
  pedidosHabilitados,
  mensajeDeshabilitado,
  onSelectUnit,
  onSelectCategory,
  onAddItem,
}) {
  const [catalogo, setCatalogo] = useState({ unidades: [], ofertas: [], productos: [], categorias: [] });
  const [inspected, setInspected] = useState(null);
  const [detailQty, setDetailQty] = useState(1);

  useEffect(() => {
    webApi('/web/catalogo')
      .then((res) =>
        setCatalogo({
          unidades: res.unidades || [],
          ofertas: res.ofertas || [],
          productos: res.productos || [],
          categorias: res.categorias || [],
        })
      )
      .catch(() => {});
  }, []);

  const destacados = catalogo.productos.slice(0, 8);

  return (
    <div>
      <HeroCarousel slides={carruselSlides} onSelectUnit={onSelectUnit} />

      <div className="ml-container">
        {!pedidosHabilitados && (
          <div
            style={{
              background: '#fdecea',
              border: '1px solid #f5c2c7',
              color: '#c62828',
              padding: '0.95rem 1.1rem',
              borderRadius: '8px',
              fontWeight: 700,
              marginBottom: '1.15rem',
            }}
          >
            ⛔ {mensajeDeshabilitado}
          </div>
        )}

        <section className="ml-benefits">
          {((catalogo.unidades && catalogo.unidades.length > 0)
            ? catalogo.unidades
            : [{ id: 1, nombre: 'Minimarket' }, { id: 2, nombre: 'Licoreria' }, { id: 3, nombre: 'Libreria' }, { id: 4, nombre: 'Ferreteria' }]
          ).map((u) => {
            const n = (u.nombre || '').toLowerCase();
            const icon = n.includes('licor')
              ? '🍺'
              : n.includes('librer')
              ? '📚'
              : n.includes('ferret')
              ? '🛠️'
              : n.includes('helad')
              ? '🍦'
              : '🛒';
            const sub = n.includes('licor')
              ? 'Cervezas, packs y licores'
              : n.includes('librer')
              ? 'Útiles escolares y oficina'
              : n.includes('ferret')
              ? 'Herramientas y hogar'
              : n.includes('helad')
              ? 'Helados, paletas y chupetes'
              : 'Productos seleccionados';
            return (
              <div key={u.id} className="ml-benefits__item" onClick={() => onSelectUnit(u.nombre)} style={{ cursor: 'pointer' }}>
                <div className="ml-benefits__icon">{icon}</div>
                <div>
                  <div className="ml-benefits__title">{u.nombre}</div>
                  <div className="ml-benefits__sub">{sub}</div>
                </div>
              </div>
            );
          })}
        </section>

        {catalogo.categorias.length > 0 && (
          <section className="ml-categories-section">
            <div className="ml-categories-section__head">
              <h2>🗂️ Explora por Categorías</h2>
              <span>{catalogo.categorias.length} categorías disponibles</span>
            </div>
            <div className="ml-categories-section__list">
              {catalogo.categorias.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="ml-categories-section__pill"
                  onClick={() => onSelectCategory(c.nombre)}
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </section>
        )}

        <OfferBanner ofertas={catalogo.ofertas} />

        <div className="ml-toolbar">
          <div className="ml-toolbar__count">
            <strong>Productos Destacados de la Tienda</strong>
          </div>
          <button
            type="button"
            className="ml-product-card__add-btn"
            onClick={() => onSelectUnit('Todos')}
          >
            Ver todo el catálogo →
          </button>
        </div>

        <div className="ml-grid">
          {destacados.map((p) => (
            <ProductTile
              key={p.id}
              producto={p}
              onAdd={onAddItem}
              onInspect={(prod) => {
                setDetailQty(1);
                setInspected(prod);
              }}
            />
          ))}
        </div>
      </div>

      {inspected && (
        <div className="ml-modal-backdrop" onClick={() => setInspected(null)}>
          <div className="ml-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ml-detail-modal__grid">
              <div className="ml-detail-modal__media">
                {inspected.imagen_url ? (
                  <img src={inspected.imagen_url} alt={inspected.nombre} />
                ) : (
                  '🛍️'
                )}
              </div>
              <div className="ml-detail-modal__info">
                <span className="ml-product-card__cat">
                  {inspected.categoria?.unidad_negocio?.nombre} · {inspected.categoria?.nombre}
                </span>
                <h2>{inspected.nombre}</h2>
                <div className="ml-product-card__price">
                  S/ {Number(inspected.ofertas_vigentes?.[0]?.precio_oferta || inspected.precio_venta).toFixed(2)}{' '}
                  <small style={{ fontSize: '0.8rem', fontWeight: 500 }}>/ {inspected.tipo_unidad}</small>
                </div>
                {Number(inspected.stock) <= 0 ? (
                  <p style={{ fontSize: '0.88rem', color: 'var(--web-danger)', fontWeight: 800 }}>
                    🚫 Producto agotado temporalmente
                  </p>
                ) : (
                  <>
                    <p style={{ fontSize: '0.86rem', color: 'var(--web-success)', fontWeight: 700 }}>
                      ✓ Disponible para recojo o entrega
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <label style={{ fontSize: '0.86rem', fontWeight: 600 }}>Cantidad:</label>
                      <input
                        type="number"
                        min={inspected.tipo_unidad === 'Kilogramo' ? '0.25' : '1'}
                        step={inspected.tipo_unidad === 'Kilogramo' ? '0.25' : '1'}
                        value={detailQty}
                        onChange={(e) => setDetailQty(Number(e.target.value) || 1)}
                        className="checkout-form__input"
                        style={{ width: '95px' }}
                      />
                    </div>
                  </>
                )}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
                  <button
                    type="button"
                    className="ml-product-card__add-btn"
                    style={{ flex: 1 }}
                    disabled={Number(inspected.stock) <= 0}
                    onClick={() => {
                      if (Number(inspected.stock) <= 0) return;
                      onAddItem(inspected, null, detailQty);
                      setInspected(null);
                    }}
                  >
                    {Number(inspected.stock) <= 0 ? '🚫 Producto Agotado' : 'Agregar al carrito'}
                  </button>
                  <button
                    type="button"
                    className="ml-product-card__detail-btn"
                    onClick={() => setInspected(null)}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
