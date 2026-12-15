import React from 'react';

export function OfferBanner({ ofertas }) {
  if (!ofertas || ofertas.length === 0) return null;

  return pug`
    section.ml-offers-box
      .ml-offers-box__head
        h2 Ofertas del día en Minimarket Z3dGina
        span Promociones vigentes
      .ml-offers-box__strip
        each of in ofertas
          .ml-offers-box__card(key=of.id)
            span.ml-offers-box__tag= of.motivo
            strong= of.titulo
            .ml-offers-box__price S/ #{Number(of.precio_oferta).toFixed(2)}
  `;
}
