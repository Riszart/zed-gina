import { useMemo, useState } from 'react';

export function useWebCart() {
  const [items, setItems] = useState([]);

  const addItem = (producto, presentacion = null, qty = 1) => {
    if (Number(producto?.stock ?? 0) <= 0) return;
    const key = `${producto.id}-${presentacion ? presentacion.id : 'base'}`;
    const oferta = !presentacion ? producto.ofertas_vigentes?.[0] : null;
    const basePrice = presentacion ? Number(presentacion.precio_venta) : Number(producto.precio_venta);
    const precio = oferta ? Math.min(basePrice, Number(oferta.precio_oferta)) : basePrice;

    setItems((prev) => {
      const ex = prev.find((i) => i.key === key);
      if (ex) {
        return prev.map((i) =>
          i.key === key ? { ...i, cantidad: Number((i.cantidad + qty).toFixed(3)) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          id_producto: producto.id,
          id_presentacion: presentacion ? presentacion.id : null,
          nombre: presentacion ? `${producto.nombre} (${presentacion.nombre_presentacion})` : producto.nombre,
          precio_unitario: precio,
          cantidad: qty,
        },
      ];
    });
  };

  const changeQty = (key, delta) => {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, cantidad: Number((i.cantidad + delta).toFixed(3)) } : i))
        .filter((i) => i.cantidad > 0)
    );
  };

  const clear = () => setItems([]);

  const count = useMemo(() => items.reduce((a, i) => a + i.cantidad, 0), [items]);
  const total = useMemo(
    () => Number(items.reduce((acc, i) => acc + i.precio_unitario * i.cantidad, 0).toFixed(2)),
    [items]
  );

  return { items, addItem, changeQty, clear, count, total };
}
