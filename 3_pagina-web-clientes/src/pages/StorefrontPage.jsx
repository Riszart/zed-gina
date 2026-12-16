import { useEffect, useState } from 'react';
import { webApi } from '../api/webClient';
import { useCatalogFilter } from '../hooks/useCatalogFilter';
import { OfferBanner } from '../components/catalog/OfferBanner.pug.jsx';
import { ProductTile } from '../components/catalog/ProductTile.pug.jsx';

export function StorefrontPage({
  search,
  selectedUnit,
  initialCategory = 'Todas',
  pedidosHabilitados,
  mensajeDeshabilitado,
  onAddItem,
}) {
  const [catalogo, setCatalogo] = useState({ unidades: [], ofertas: [], productos: [], categorias: [] });
  const [error, setError] = useState('');
  const [inspected, setInspected] = useState(null);
  const [detailQty, setDetailQty] = useState(1);
  const [visibleCount, setVisibleCount] = useState(16);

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
      .catch((err) => setError(err.message));
  }, []);

  const { sortBy, setSortBy, selectedCategory, setSelectedCategory, categories, filtered } =
    useCatalogFilter(catalogo.productos, search, selectedUnit);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'Todas');
    setVisibleCount(16);
  }, [initialCategory, selectedUnit, setSelectedCategory]);

  const labelUnidad =
    selectedUnit === 'Todos'
      ? 'Todo el catálogo'
      : selectedUnit === 'Heladeria'
      ? 'Heladería'
      : selectedUnit;

  const displayed = filtered.slice(0, visibleCount);

  return (
    <div className="ml-container">
      {!pedidosHabilitados && (
        <div
          style={{
            background: '#fdecea',
            border: '1px solid #f5c2c7',
            color: '#c62828',
            padding: '0.9rem 1.1rem',
            borderRadius: '8px',
            fontWeight: 700,
            marginBottom: '1rem',
          }}
        >
          ⛔ {mensajeDeshabilitado}
        </div>
      )}

      {error && <p style={{ color: '#c62828', marginBottom: '1rem', fontWeight: 700 }}>{error}</p>}

      {selectedUnit === 'Ofertas' && <OfferBanner ofertas={catalogo.ofertas} />}

      {/* Barra rápida de categorías */}
      {categories.length > 1 && (
        <section className="ml-categories-section" style={{ marginBottom: '1rem' }}>
          <div className="ml-categories-section__list">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`ml-categories-section__pill ${selectedCategory === cat ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="ml-toolbar">
        <div className="ml-toolbar__count">
          <strong>{filtered.length}</strong> resultados en <strong>{labelUnidad}</strong>
          {selectedCategory !== 'Todas' && ` · Categoría: ${selectedCategory}`}
        </div>
        <div className="ml-toolbar__controls">
          <select
            className="ml-toolbar__select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="relevancia">Ordenar: Relevancia</option>
            <option value="precio_asc">Menor precio</option>
            <option value="precio_desc">Mayor precio</option>
          </select>
        </div>
      </div>

      <div className="ml-grid">
        {displayed.map((p) => (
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

      {filtered.length > visibleCount && (
        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <button
            type="button"
            className="ml-product-card__add-btn"
            onClick={() => setVisibleCount((c) => c + 16)}
          >
            Cargar más productos ({filtered.length - visibleCount} restantes)
          </button>
        </div>
      )}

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
