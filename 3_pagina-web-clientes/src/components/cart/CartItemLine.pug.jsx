import React from 'react';

export function CartItemLine({ item, onChangeQty }) {
  const subtotalTxt = (item.cantidad * item.precio_unitario).toFixed(2);
  const unitTxt = Number(item.precio_unitario).toFixed(2);

  return pug`
    .cart-drawer__line
      div
        .cart-drawer__line-name= item.nombre
        .cart-drawer__line-sub S/ #{unitTxt} c/u · Subtotal: S/ #{subtotalTxt}
      .cart-drawer__qty
        button(type="button" onClick=(() => onChangeQty(item.key, -1))) −
        span= item.cantidad
        button(type="button" onClick=(() => onChangeQty(item.key, 1))) +
  `;
}
