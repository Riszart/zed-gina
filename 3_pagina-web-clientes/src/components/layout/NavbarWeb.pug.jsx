import React from 'react';

export function NavbarWeb({
  empresa,
  unidades,
  pedidosHabilitados,
  cartCount,
  cartTotal,
  search,
  onSearchChange,
  selectedUnit,
  onSelectUnit,
  onGoHome,
  onOpenCart,
  onViewTrack,
  view,
  theme,
  onToggleTheme,
}) {
  const handleSearch = (e) => onSearchChange(e.target.value);
  const totalTxt = Number(cartTotal || 0).toFixed(2);
  const dynamicUnits = (unidades && unidades.length > 0)
    ? unidades.map((u) => u.nombre)
    : ['Minimarket', 'Licoreria', 'Libreria', 'Ferreteria'];
  const navUnits = ['Todos', 'Ofertas', ...dynamicUnits];
  const horarioTxt = empresa?.horario || 'Lunes a Domingo de 06:00 a.m. a 10:00 p.m.';
  const nombreAlt = empresa?.nombre_comercial || 'ZED-GINA';
  const logoStyle = { height: '42px', width: 'auto', borderRadius: '6px', display: 'block' };

  return pug`
    header.ml-header
      .ml-header__top
        .ml-header__brand(onClick=onGoHome)
          img(src="/logo-zedgina.png" alt=nombreAlt style=logoStyle)
        .ml-header__search
          input(
            type="search"
            placeholder="Buscar productos, categorías, ofertas..."
            value=search
            onChange=handleSearch
          )
          button(type="button" aria-label="Buscar") 🔍
        .ml-header__right
          button.ml-header__theme-btn(type="button" onClick=onToggleTheme)
            = theme === 'dark' ? '☀️ Claro' : '🌙 Oscuro'
          button.ml-header__cart-btn(type="button" onClick=onOpenCart)
            | 🛒 S/ #{totalTxt}
            span.ml-header__cart-badge= cartCount
      .ml-header__nav-bar
        .ml-header__nav-inner
          nav.ml-header__links
            button.ml-header__link(
              type="button"
              className=(view === 'home' ? 'is-active' : '')
              onClick=onGoHome
            ) 🏠 Inicio
            each u in navUnits
              button.ml-header__link(
                key=u
                type="button"
                className=(view === 'store' && selectedUnit === u ? 'is-active' : '')
                onClick=(() => onSelectUnit(u))
              )= u === 'Todos' ? 'Catálogo Completo' : u
            button.ml-header__link(
              type="button"
              className=(view === 'track' ? 'is-active' : '')
              onClick=onViewTrack
            ) Seguir mi pedido
          .ml-header__location 🕒 #{horarioTxt}
  `;
}
