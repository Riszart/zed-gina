import { useMemo, useState } from 'react';

export function usePosCart() {
  const [items, setItems] = useState([]);

  const addItem = (producto, presentacion = null, cantidadInicial = 1) => {
    const key = `${producto.id}-${presentacion ? presentacion.id : 'base'}`;
    const oferta = !presentacion && producto.ofertas_vigentes?.length
      ? producto.ofertas_vigentes[0]
      : null;

    setItems((prev) => {
      const exists = prev.find((i) => i.key === key);
      if (exists) {
        return prev.map((i) =>
          i.key === key ? { ...i, cantidad: Number((i.cantidad + cantidadInicial).toFixed(3)) } : i
        );
      }
      const basePrice = presentacion ? Number(presentacion.precio_venta) : Number(producto.precio_venta);
      const precioFinal = oferta && cantidadInicial >= Number(oferta.cantidad_minima)
        ? Math.min(basePrice, Number(oferta.precio_oferta))
        : basePrice;

      return [
        ...prev,
        {
          key,
          id_producto: producto.id,
          id_presentacion: presentacion ? presentacion.id : null,
          nombre: producto.nombre,
          presentacion_nombre: presentacion ? presentacion.nombre_presentacion : producto.tipo_unidad,
          tipo_unidad: producto.tipo_unidad,
          factor_unidades: presentacion ? Number(presentacion.factor_unidades) : 1,
          cantidad: Number(cantidadInicial),
          precio_unitario: precioFinal,
          tiene_oferta: Boolean(oferta),
          stock_disponible: Number(producto.stock),
        },
      ];
    });
  };

  const updateCantidad = (key, nuevaCantidad) => {
    const val = Number(nuevaCantidad);
    if (Number.isNaN(val) || val <= 0) return;
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, cantidad: val } : i)));
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const clearCart = () => setItems([]);

  const totals = useMemo(() => {
    const total = Number(
      items.reduce((acc, i) => acc + i.precio_unitario * i.cantidad, 0).toFixed(2)
    );
    const subtotal = Number((total / 1.18).toFixed(2));
    const igv = Number((total - subtotal).toFixed(2));
    return { subtotal, igv, total };
  }, [items]);

  return { items, addItem, updateCantidad, removeItem, clearCart, totals };
}
