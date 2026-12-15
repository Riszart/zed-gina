import React, { useEffect, useState } from 'react';

export function HeroCarousel({ slides, onSelectUnit }) {
  const list = slides && slides.length > 0 ? slides : [];
  const [index, setIndex] = useState(0);

  // Desplazamiento automático cada 5 segundos (5000 ms)
  useEffect(() => {
    if (list.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % list.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [list.length]);

  if (list.length === 0) return null;
  const current = list[index % list.length];
  const c1 = current.color_fondo || '#1e3f1a';
  const c2 = current.color_fondo_2 || '#3a7233';
  const tipo = current.tipo_fondo || 'DEGRADADO_LINEAL';

  let bgStyle = { background: `linear-gradient(120deg, ${c1} 0%, ${c2} 100%)` };
  if (tipo === 'IMAGEN' && current.imagen_fondo) {
    bgStyle = {
      backgroundImage: `linear-gradient(rgba(15, 25, 14, 0.55), rgba(15, 25, 14, 0.55)), url(${current.imagen_fondo})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  } else if (tipo === 'SOLIDO') {
    bgStyle = { background: c1 };
  } else if (tipo === 'DEGRADADO_RADIAL') {
    bgStyle = { background: `radial-gradient(circle at top left, ${c1}, ${c2})` };
  }

  const prevSlide = () => setIndex((prev) => (prev - 1 + list.length) % list.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % list.length);

  return pug`
    section.ml-carousel(style=bgStyle)
      .ml-carousel__inner
        .ml-carousel__content
          span.ml-hero__eyebrow= current.etiqueta
          h1.ml-hero__title= current.titulo
          if current.subtitulo
            p.ml-hero__desc= current.subtitulo
          div(style={ marginTop: '1rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap' })
            button.ml-hero__cta(
              type="button"
              onClick=(() => onSelectUnit(current.enlace_unidad || 'Todos'))
            )= current.texto_boton || 'Explorar Catálogo'

        if list.length > 1
          .ml-carousel__arrows
            button.ml-carousel__arrow(type="button" onClick=prevSlide aria-label="Anterior") ‹
            button.ml-carousel__arrow(type="button" onClick=nextSlide aria-label="Siguiente") ›

      if list.length > 1
        .ml-carousel__dots
          each s, idx in list
            button.ml-carousel__dot(
              key=s.id
              type="button"
              className=(idx === (index % list.length) ? 'is-active' : '')
              onClick=(() => setIndex(idx))
              aria-label=("Banner " + (idx + 1))
            )
  `;
}
