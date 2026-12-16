import React from 'react';

export function ProductTile({ producto, onAdd, onInspect }) {
  const oferta = producto.ofertas_vigentes && producto.ofertas_vigentes[0] ? producto.ofertas_vigentes[0] : null;
  const precioNormal = Number(producto.precio_venta);
  const precio = oferta ? Math.min(precioNormal, Number(oferta.precio_oferta)) : precioNormal;
  const ahorroPct = oferta && precioNormal > 0 ? Math.round(((precioNormal - precio) / precioNormal) * 100) : 0;
  const categoriaNombre = producto.categoria ? producto.categoria.nombre : 'Minimarket';
  const agotado = Number(producto.stock) <= 0;
  const presentaciones = producto.presentaciones || [];
  const imgUrl = producto.imagen_url || null;

  const getEmoji = (cat) => {
    const c = (cat || '').toLowerCase();
    if (c.includes('cerveza') || c.includes('licor')) return '🍺';
    if (c.includes('bebida')) return '🥤';
    if (c.includes('lácteo') || c.includes('lacteo')) return '🥛';
    if (c.includes('helado')) return '🍦';
    if (c.includes('útil') || c.includes('util')) return '📓';
    if (c.includes('golosina') || c.includes('snack')) return '🍫';
    if (c.includes('ferret')) return '🛠️';
    return '🛒';
  };
  const emoji = getEmoji(categoriaNombre);

  return pug`
    article.ml-product-card(className=(agotado ? 'is-out-of-stock' : ''))
      .ml-product-card__media-wrap
        .ml-product-card__media(onClick=(() => onInspect(producto)))
          if oferta && !agotado
            span.ml-product-card__offer-tag OFERTA #{oferta.motivo}
          if agotado
            span.ml-product-card__soldout-tag 🚫 PRODUCTO AGOTADO
          if imgUrl
            img(src=imgUrl alt=producto.nombre)
          else
            span= emoji
      .ml-product-card__body
        span.ml-product-card__cat= categoriaNombre
        h3.ml-product-card__title(onClick=(() => onInspect(producto)))= producto.nombre
        if oferta
          span.ml-product-card__old-price S/ #{precioNormal.toFixed(2)}
        .ml-product-card__price-line
          span.ml-product-card__price S/ #{precio.toFixed(2)}
          if ahorroPct > 0
            span.ml-product-card__discount #{ahorroPct}% OFF
        if agotado
          span.ml-product-card__shipping(style={ color: 'var(--web-danger)' }) 🚫 Producto agotado temporalmente
        else
          span.ml-product-card__shipping ✓ Disponible para pedido online
        if presentaciones.length > 0
          .ml-product-card__packs
            each pres in presentaciones
              button.ml-product-card__pack-pill(
                key=pres.id
                type="button"
                disabled=agotado
                onClick=(() => !agotado && onAdd(producto, pres))
              ) + #{pres.nombre_presentacion} (S/ #{Number(pres.precio_venta).toFixed(2)})
      .ml-product-card__actions
        button.ml-product-card__add-btn(
          type="button"
          disabled=agotado
          onClick=(() => !agotado && onAdd(producto, null))
        )= agotado ? '🚫 Producto Agotado' : 'Agregar al carrito'
        button.ml-product-card__detail-btn(type="button" onClick=(() => onInspect(producto))) Ver
  `;
}
