import React from 'react';
import { CartItemLine } from './CartItemLine.pug.jsx';
import { CheckoutForm } from './CheckoutForm.pug.jsx';

export function CartDrawer({
  open,
  onClose,
  items,
  total,
  onChangeQty,
  onSubmit,
  submitting,
  enviosHabilitados,
  mensajeEnviosDeshabilitados,
}) {
  if (!open) return null;
  const stopProp = (e) => e.stopPropagation();
  const totalTxt = Number(total || 0).toFixed(2);

  return pug`
    .drawer-backdrop(onClick=onClose)
      aside.cart-drawer(onClick=stopProp)
        .cart-drawer__header
          h2.cart-drawer__title 🛒 Tu Carrito de Compras
          button.cart-drawer__close(type="button" onClick=onClose) Cerrar ✕
        .cart-drawer__body
          if items.length === 0
            .cart-drawer__empty
              p Tu carrito está vacío.
              p Agrega productos del catálogo para hacer tu pedido anticipado.
          else
            each item in items
              CartItemLine(key=item.key item=item onChangeQty=onChangeQty)
            .cart-drawer__total-box
              span Total a Pagar
              span S/ #{totalTxt}
            CheckoutForm(
              disabled=(items.length === 0)
              onSubmit=onSubmit
              submitting=submitting
              enviosHabilitados=enviosHabilitados
              mensajeEnviosDeshabilitados=mensajeEnviosDeshabilitados
            )
  `;
}
