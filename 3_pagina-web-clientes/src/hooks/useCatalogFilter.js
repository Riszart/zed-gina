import { useMemo, useState } from 'react';

const normalizeStr = (s) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function useCatalogFilter(productos, search, selectedUnit) {
  const [sortBy, setSortBy] = useState('relevancia');
  const [selectedCategory, setSelectedCategory] = useState('Todas');

  const categories = useMemo(() => {
    const names = new Set();
    productos.forEach((p) => {
      if (p.categoria?.nombre) names.add(p.categoria.nombre);
    });
    return ['Todas', ...Array.from(names)];
  }, [productos]);

  const filtered = useMemo(() => {
    const q = normalizeStr(search);
    const targetUnit = normalizeStr(selectedUnit);

    const list = productos.filter((p) => {
      const catName = normalizeStr(p.categoria?.nombre);
      const unitName = normalizeStr(p.categoria?.unidad_negocio?.nombre);

      const okUnit =
        selectedUnit === 'Todos' ||
        (selectedUnit === 'Ofertas' && p.ofertas_vigentes?.length > 0) ||
        unitName === targetUnit ||
        (targetUnit.startsWith('helader') && catName.includes('helado'));

      const okCat = selectedCategory === 'Todas' || p.categoria?.nombre === selectedCategory;
      const okSearch =
        !q ||
        normalizeStr(p.nombre).includes(q) ||
        catName.includes(q);
      return okUnit && okCat && okSearch;
    });

    const getEffectivePrice = (p) => {
      const of = p.ofertas_vigentes?.[0];
      return of ? Math.min(Number(p.precio_venta), Number(of.precio_oferta)) : Number(p.precio_venta);
    };

    if (sortBy === 'precio_asc') {
      return [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'precio_desc') {
      return [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return list;
  }, [productos, search, selectedUnit, selectedCategory, sortBy]);

  return { sortBy, setSortBy, selectedCategory, setSelectedCategory, categories, filtered };
}
