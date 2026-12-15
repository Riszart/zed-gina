import React, { useState } from 'react';

function renderSocialSvg(plataforma) {
  const p = (plataforma || '').toLowerCase();
  if (p === 'facebook') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
      </svg>
    );
  }
  if (p === 'instagram') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
      </svg>
    );
  }
  if (p === 'tiktok') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    );
  }
  if (p === 'youtube') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }
  if (p === 'x') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (p === 'telegram') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
    </svg>
  );
}

export function FooterWeb({ empresa, unidades, onGoHome, onSelectUnit, onViewTrack }) {
  const [legalModal, setLegalModal] = useState(null);
  const [reclamoEnviado, setReclamoEnviado] = useState(false);

  const nombre = empresa?.nombre_comercial || 'ZED-GINA';
  const razon = empresa?.razon_social || 'ZED-GINA — Tu Bodega de Confianza';
  const tieneRuc = empresa?.tiene_ruc !== false && Boolean(empresa?.ruc && String(empresa.ruc).trim());
  const ruc = tieneRuc ? String(empresa.ruc).trim() : '';
  const direccion = empresa?.direccion || 'Comunidad Urbana Autogestionaria de Huaycán, Ate Vitarte, Lima, Perú';
  const correo = empresa?.correo ? String(empresa.correo).trim() : '';
  const horario = empresa?.horario || 'Lunes a Domingo de 06:00 a.m. a 10:00 p.m.';
  const rawLema = empresa?.mensaje_pie ? String(empresa.mensaje_pie).trim() : '';
  const lemaPie =
    rawLema && !rawLema.includes('18%')
      ? rawLema
      : 'ZED-GINA — Calidad, confianza y buenos precios todos los días para tu hogar.';

  const redesActivas = Array.isArray(empresa?.redes_sociales)
    ? empresa.redes_sociales.filter((r) => r && r.activo !== false && String(r.url || '').trim())
    : [];

  const dynamicUnits = (unidades && unidades.length > 0)
    ? unidades
    : [
        { id: 1, nombre: 'Minimarket' },
        { id: 2, nombre: 'Licoreria' },
        { id: 3, nombre: 'Libreria' },
        { id: 4, nombre: 'Ferreteria' },
      ];

  const closeModal = () => {
    setLegalModal(null);
    setReclamoEnviado(false);
  };

  const handleReclamoSubmit = (e) => {
    e.preventDefault();
    setReclamoEnviado(true);
  };

  return pug`
    div
      //- Tira superior estilo Mercado Libre con 3 pilares de valor adaptados al negocio
      section.ml-trust-strip
        .ml-trust-strip__inner
          .ml-trust-strip__item
            .ml-trust-strip__icon 💳
            h3.ml-trust-strip__title Paga con Efectivo, Yape, Plin o Fiado
            p.ml-trust-strip__desc Elige tu medio de pago favorito en tienda o desde casa con verificación rápida.
            button.ml-trust-strip__link(type="button" onClick=(() => setLegalModal('pagos'))) Ver modalidades de pago y fiado

          .ml-trust-strip__divider

          .ml-trust-strip__item
            .ml-trust-strip__icon ⚡
            h3.ml-trust-strip__title Recojo Express sin hacer cola
            p.ml-trust-strip__desc Arma tu pedido online y recógelo listo en mostrador en minutos.
            button.ml-trust-strip__link(type="button" onClick=(() => onSelectUnit('Todos'))) Explorar catálogo online

          .ml-trust-strip__divider

          .ml-trust-strip__item
            .ml-trust-strip__icon 🛡️
            h3.ml-trust-strip__title Calidad y confianza en tu barrio
            p.ml-trust-strip__desc Productos frescos, precios de bodega y seguimiento en tiempo real de tu pedido.
            button.ml-trust-strip__link(type="button" onClick=onViewTrack) Seguir el estado de mi pedido

      //- Footer principal híbrido Promart + Mercado Libre con colores oficiales ZED-GINA
      footer.pe-footer
        .pe-footer__main
          //- Columna 1: Marca, Redes Sociales Dinámicas y Horario/Correo
          .pe-footer__col
            .pe-footer__brand
              img(src="/logo-zedgina.png" alt=nombre style={ height: '48px', width: 'auto', borderRadius: '6px' })
            if redesActivas.length > 0
              p.pe-footer__social-title Síguenos en nuestras redes
              .pe-footer__socials
                each red, idx in redesActivas
                  a.pe-footer__social-btn(
                    key=(red.id || idx)
                    href=red.url
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label=(red.nombre || red.plataforma)
                    title=(red.nombre || red.plataforma)
                  )= renderSocialSvg(red.plataforma)

            .pe-footer__contact-box
              p.pe-footer__text 🕒 Horario de atención: #{horario}
              if correo
                p.pe-footer__text ✉️ Correo: #{correo}
              p.pe-footer__text 📍 #{direccion}

          //- Columna 2: Unidades de Negocio
          .pe-footer__col
            h4.pe-footer__heading Unidades de Negocio
            ul.pe-footer__list
              li
                button(type="button" onClick=onGoHome) Inicio
              li
                button(type="button" onClick=(() => onSelectUnit('Todos'))) Catálogo Completo
              li
                button(type="button" onClick=(() => onSelectUnit('Ofertas'))) Ofertas y Promociones
              each u in dynamicUnits
                li(key=u.id)
                  button(type="button" onClick=(() => onSelectUnit(u.nombre)))= u.nombre

          //- Columna 3: Sobre el Negocio y Modalidades de Pago
          .pe-footer__col
            h4.pe-footer__heading Sobre #{nombre}
            ul.pe-footer__list
              li
                button(type="button" onClick=onGoHome) Portada y Novedades
              li
                button(type="button" onClick=onViewTrack) Seguir mi Pedido
              li
                button(type="button" onClick=(() => setLegalModal('pagos'))) Modalidades de Pago (Efectivo / Yape / Plin / Fiado)
              li
                button(type="button" onClick=(() => setLegalModal('fiado'))) Políticas y Requisitos de Fiado
              li
                button(type="button" onClick=(() => setLegalModal('cambios'))) Prioridad de Stock y Recojo

          //- Columna 4: Legales y Libro de Reclamaciones
          .pe-footer__col
            h4.pe-footer__heading Legales y Consumidor
            ul.pe-footer__list
              li
                button(type="button" onClick=(() => setLegalModal('terminos'))) Términos y Condiciones
              li
                button(type="button" onClick=(() => setLegalModal('privacidad'))) Política de Privacidad (Ley N° 29733)
              li
                button(type="button" onClick=(() => setLegalModal('cambios'))) Política de Cambios y Devoluciones
            button.pe-footer__reclamaciones-btn(type="button" onClick=(() => setLegalModal('reclamaciones')) style={ marginTop: '0.85rem' })
              .pe-footer__reclamaciones-icon 📖
              div
                strong LIBRO DE RECLAMACIONES
                small Ley N° 29571 · INDECOPI
            .pe-footer__alcohol-box
              strong ⚠️ LEY N° 28681 (+18):
              span  Prohibida la venta de bebidas alcohólicas a menores de 18 años. Tomar en exceso es dañino.

        .pe-footer__bottom
          .pe-footer__bottom-inner
            span
              | Copyright © 2026 #{razon}
              if tieneRuc
                |  · RUC: #{ruc}
              |  · #{direccion}
            span(style={ fontWeight: 700, color: '#fbbf24' }) ✨ #{lemaPie}

      if legalModal
        .ml-modal-backdrop(onClick=closeModal)
          .pe-legal-modal(onClick=((e) => e.stopPropagation()))
            .pe-legal-modal__head
              h3
                if legalModal === 'pagos'
                  | 💳 Modalidades de Pago en #{nombre}
                else if legalModal === 'fiado'
                  | 📒 Políticas y Condiciones de Crédito (Fiado)
                else if legalModal === 'reclamaciones'
                  | 📖 Libro de Reclamaciones Virtual (Ley N° 29571)
                else if legalModal === 'privacidad'
                  | 🔒 Política de Privacidad y Protección de Datos (Ley N° 29733)
                else if legalModal === 'cambios'
                  | 🔄 Política de Cambios, Devoluciones y Reserva de Stock
                else
                  | 📜 Términos y Condiciones del Portal Web
              button.pe-legal-modal__close(type="button" onClick=closeModal) Cerrar ✕

            .pe-legal-modal__body
              p
                strong Establecimiento: 
                | #{razon}
                if tieneRuc
                  |  · RUC: #{ruc}
                |  · Dirección: #{direccion}

              if legalModal === 'pagos'
                p En #{nombre} aceptamos las siguientes modalidades de pago para tu comodidad:
                ul(style={ paddingLeft: '1.2rem', display: 'grid', gap: '0.55rem' })
                  li
                    strong 💵 Efectivo (Soles S/): 
                    | Pago presencial al momento de recoger tu pedido en mostrador o contra entrega local, con cálculo exacto de vuelto.
                  li
                    strong 📱 Yape: 
                    | Transferencia digital instantánea desde casa o en caja. Todo pago por Yape pasa por verificación obligatoria en caja antes de entregar los productos.
                  li
                    strong 💜 Plin: 
                    | Pago rápido mediante billetera digital Plin en mostrador o desde casa, sujeto a confirmación en caja.
                  li
                    strong 📒 Crédito Directo (Fiado — Solo clientes calificados): 
                    | Línea de crédito personal otorgada únicamente a clientes habituales que cumplan con nuestras políticas de evaluación y buen historial.
                button.checkout-form__submit(type="button" onClick=(() => setLegalModal('fiado')) style={ marginTop: '0.35rem' })
                  | Ver Políticas y Requisitos para Acceder al Fiado →

              else if legalModal === 'fiado'
                p
                  strong Importante sobre el Crédito Directo (Fiado): 
                  | El otorgamiento de fiado es un beneficio exclusivo de confianza y no un derecho automático por realizar compras en el establecimiento.
                ul(style={ paddingLeft: '1.2rem', display: 'grid', gap: '0.55rem' })
                  li
                    strong 1. No basta con solo comprar: 
                    | Realizar compras ocasionales o ser cliente nuevo no habilita automáticamente la opción de fiado.
                  li
                    strong 2. Historial de buen comprador y buen pagador: 
                    | Para solicitar una línea de fiado, el cliente debe acreditar frecuencia constante de compra, responsabilidad y puntualidad ejemplar en sus pagos anteriores, previa evaluación y aprobación de la administración.
                  li
                    strong 3. Límite de crédito y plazos: 
                    | Cada cliente aprobado cuenta con un tope máximo asignado en soles y debe amortizar o cancelar su deuda en las fechas acordadas para mantener activa su línea.
                  li
                    strong 4. Derecho de reserva, suspensión y cancelación: 
                    | #{razon} se reserva el derecho de denegar, reducir o suspender definitivamente el fiado a cualquier cliente que incurra en retrasos, incumplimiento de pago, faltas de respeto al personal o cualquier infracción a las normas de convivencia del local.

              else if legalModal === 'reclamaciones'
                if reclamoEnviado
                  .order-status-card__ok
                    | ✅ Hoja de Reclamación registrada correctamente. Conforme al D.S. N° 011-2011-PCM, recibirá respuesta formal en un plazo máximo de 15 días hábiles improrrogables.
                else
                  form.checkout-form(onSubmit=handleReclamoSubmit)
                    input.checkout-form__input(placeholder="Nombres y Apellidos del Consumidor *" required)
                    input.checkout-form__input(placeholder="DNI / CE *" required)
                    input.checkout-form__input(placeholder="Correo Electrónico para respuesta *" type="email" required)
                    select.checkout-form__input
                      option(value="RECLAMO") Reclamo (Disconformidad relacionada a los productos o servicios)
                      option(value="QUEJA") Queja (Malestar o descontento respecto a la atención al público)
                    input.checkout-form__input(placeholder="Detalle del reclamo o queja y pedido del consumidor *" required)
                    button.checkout-form__submit(type="submit") Registrar Hoja de Reclamación

              else if legalModal === 'privacidad'
                p De conformidad con la Ley N° 29733 (Ley de Protección de Datos Personales del Perú) y su Reglamento (D.S. N° 003-2013-JUS), #{razon} informa que los datos personales proporcionados al registrar un pedido se recopilan únicamente para gestionar, verificar y entregar los pedidos solicitados en el establecimiento.
                p
                  | El titular de los datos puede ejercer sus derechos de Acceso, Rectificación, Cancelación y Oposición (ARCO)
                  if correo
                    |  escribiendo al correo #{correo} o
                  |  acudiendo presencialmente a #{direccion}.

              else if legalModal === 'cambios'
                p 1. Prioridad de Stock Local: Los pedidos realizados en la web generan una reserva temporal sujeta a la disponibilidad física en tienda. Si una venta presencial agota el producto antes del recojo, el sistema notificará el estado CON_FALTANTE_LOCAL.
                p 2. Cambios y Devoluciones (Ley N° 29571): Todo cambio por falla de fábrica o vencimiento se atiende presentando la boleta interna de control en mostrador dentro de las 24 horas posteriores a la entrega, conservando el empaque sellado.

              else
                p El presente portal web pertenece a #{razon}, ubicado en #{direccion}.
                p Todos los precios mostrados en el catálogo están expresados en Soles (S/) y son válidos para compras en tienda o pedidos web sujetos a stock disponible.
                p El acceso a compras al fiado se rige estrictamente por nuestras Políticas y Condiciones de Crédito (requiere historial comprobado de buen comprador y buen pagador; el establecimiento se reserva el derecho de admisión y suspensión ante cualquier infracción).
                p La venta de bebidas alcohólicas está estrictamente prohibida a menores de 18 años conforme a la Ley N° 28681; el personal de caja solicitará DNI al momento de la entrega.
  `;
}
