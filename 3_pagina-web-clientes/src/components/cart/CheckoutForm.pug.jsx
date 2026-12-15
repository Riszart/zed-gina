import React, { useState } from 'react';

export function CheckoutForm({ disabled, onSubmit, submitting, enviosHabilitados, mensajeEnviosDeshabilitados }) {
  const [form, setForm] = useState({
    cliente_nombre: '',
    cliente_telefono: '',
    cliente_direccion: '',
    modalidad_entrega: 'RECOJO_TIENDA',
    metodo_pago_previsto: 'AL_RECOGER',
  });

  const onField = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = enviosHabilitados
      ? form
      : { ...form, modalidad_entrega: 'RECOJO_TIENDA' };
    onSubmit(payload);
  };

  return pug`
    form.checkout-form(onSubmit=handleSubmit)
      .checkout-form__notice
        | Reserva temporal: la venta presencial en el local tiene prioridad sobre el stock. El descuento definitivo ocurre al verificar el pago en caja.
      if !enviosHabilitados
        .checkout-form__notice(style={ background: '#fdecea', borderColor: '#f5c2c7', color: '#c62828', fontWeight: 700 })
          | ⛔ #{mensajeEnviosDeshabilitados || 'El envío a domicilio no está disponible en estos momentos. Solo recojo en tienda.'}
      input.checkout-form__input(
        placeholder="Tu nombre completo *"
        value=form.cliente_nombre
        onChange=onField('cliente_nombre')
        required
      )
      input.checkout-form__input(
        placeholder="Tu número de celular de contacto *"
        value=form.cliente_telefono
        onChange=onField('cliente_telefono')
        required
      )
      if enviosHabilitados
        input.checkout-form__input(
          placeholder="Dirección de entrega (opcional para recojo en tienda)"
          value=form.cliente_direccion
          onChange=onField('cliente_direccion')
        )
      select.checkout-form__input(
        value=(enviosHabilitados ? form.modalidad_entrega : 'RECOJO_TIENDA')
        onChange=onField('modalidad_entrega')
      )
        option(value="RECOJO_TIENDA") Recojo en tienda (sin hacer cola)
        if enviosHabilitados
          option(value="ENTREGA_LOCAL") Entrega local a domicilio
        else
          option(value="ENTREGA_LOCAL" disabled) Envío a domicilio (No disponible en estos momentos)
      select.checkout-form__input(
        value=form.metodo_pago_previsto
        onChange=onField('metodo_pago_previsto')
      )
        option(value="AL_RECOGER") Pagar al recoger (Efectivo / Yape / Plin)
        option(value="YAPE_CASA") Pagar con Yape desde casa
      button.checkout-form__submit(type="submit" disabled=(disabled || submitting))
        = submitting ? 'Registrando pedido...' : 'Confirmar Pedido Online'
  `;
}
