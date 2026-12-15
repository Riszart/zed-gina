import React from 'react';

export function OrderStatusCard({ order }) {
  if (!order) return null;
  const faltante = order.estado === 'CON_FALTANTE_LOCAL';
  const entregado = order.estado === 'PAGADO_Y_ENTREGADO';
  const listo = order.estado === 'LISTO_RECOJO' || entregado;
  const totalTxt = Number(order.total || 0).toFixed(2);

  return pug`
    section.order-status-card
      .order-status-card__head
        div
          .order-status-card__code Pedido #{order.codigo_pedido}
          p Cliente: #{order.cliente_nombre} · Tel: #{order.cliente_telefono}
        span.order-status-card__pill= order.estado
      .order-status-card__steps
        .order-status-card__step.is-done 1. Pedido Recibido
        .order-status-card__step(className=(listo ? 'is-done' : '')) 2. Verificación en Caja
        .order-status-card__step(className=(entregado ? 'is-done' : '')) 3. Pagado y Entregado
      p Modalidad: #{order.modalidad_entrega} · Pago previsto: #{order.metodo_pago_previsto}
      p Total del pedido: 
        strong S/ #{totalTxt}
      if faltante
        .order-status-card__alert
          | Aviso de Prioridad Local: Uno o más productos se agotaron por venta presencial en tienda antes del recojo. Coordina con caja al acercarte.
      if entregado
        .order-status-card__ok
          | ¡Pedido entregado! Tu compra fue verificada y completada en caja.
  `;
}
