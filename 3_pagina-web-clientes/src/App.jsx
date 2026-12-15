import { useEffect, useState } from 'react';
import { webApi } from './api/webClient';
import { useWebCart } from './hooks/useWebCart';
import { initAntiInspect } from './utils/antiInspect';
import { NavbarWeb } from './components/layout/NavbarWeb.pug.jsx';
import { FooterWeb } from './components/layout/FooterWeb.pug.jsx';
import { CartDrawer } from './components/cart/CartDrawer.pug.jsx';
import { HomePage } from './pages/HomePage';
import { StorefrontPage } from './pages/StorefrontPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';

function updateSocialMetaTags(empresa) {
  if (typeof document === 'undefined') return;
  const nombre = empresa?.nombre_comercial || 'ZED-GINA';
  const razon = empresa?.razon_social || 'ZED-GINA — Tu Bodega de Confianza';
  const direccion = empresa?.direccion || '';
  const title = `${razon} | Tienda Online`;
  const desc = `${razon}${direccion ? ` — ${direccion}` : ''}. Compra abarrotes, bebidas, licores, librería y ferretería online.`;
  const origin = window.location.origin;
  const logoUrl = `${origin}/logo-zedgina.png`;
  const currentUrl = window.location.href;

  document.title = title;

  const setMeta = (selector, attr, val) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, val);
  };

  setMeta('meta[name="description"]', 'content', desc);
  setMeta('meta[itemprop="name"]', 'content', title);
  setMeta('meta[itemprop="description"]', 'content', desc);
  setMeta('meta[itemprop="image"]', 'content', logoUrl);

  setMeta('meta[property="og:site_name"]', 'content', nombre);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', desc);
  setMeta('meta[property="og:url"]', 'content', currentUrl);
  setMeta('meta[property="og:image"]', 'content', logoUrl);
  setMeta('meta[property="og:image:secure_url"]', 'content', logoUrl);
  setMeta('meta[property="og:image:alt"]', 'content', `Logo oficial de ${nombre}`);

  setMeta('meta[name="twitter:title"]', 'content', title);
  setMeta('meta[name="twitter:description"]', 'content', desc);
  setMeta('meta[name="twitter:image"]', 'content', logoUrl);
  setMeta('meta[name="twitter:image:alt"]', 'content', `Logo oficial de ${nombre}`);
}

export default function App() {
  const cart = useWebCart();
  const [view, setView] = useState('home');
  const [search, setSearch] = useState('');
  const [selectedUnit, setSelectedUnit] = useState('Todos');
  const [selectedCat, setSelectedCat] = useState('Todas');
  const [cartOpen, setCartOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [unavailableModal, setUnavailableModal] = useState(false);
  const [unidades, setUnidades] = useState([]);
  const [devToolsBlocked, setDevToolsBlocked] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('z3dgina_web_theme') || 'light');

  const [config, setConfig] = useState({
    empresa: null,
    pedidos_web_habilitados: true,
    envios_domicilio_habilitados: true,
    mensaje_pedidos_deshabilitados: 'No disponible en estos momentos.',
    mensaje_envios_deshabilitados: 'El envío a domicilio no está disponible en estos momentos. Solo recojo en tienda.',
    carrusel_inicio: [],
  });

  useEffect(() => {
    const cleanup = initAntiInspect((isOpen) => setDevToolsBlocked(isOpen));
    return cleanup;
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('z3dgina_web_theme', theme);
  }, [theme]);

  useEffect(() => {
    webApi('/web/configuracion')
      .then((res) => {
        if (res.data) {
          setConfig(res.data);
          updateSocialMetaTags(res.data.empresa);
        }
      })
      .catch(() => {});
    webApi('/web/catalogo')
      .then((res) => {
        if (res.unidades) setUnidades(res.unidades);
      })
      .catch(() => {});
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const verificarPedidosDisponibles = () => {
    if (!config.pedidos_web_habilitados) {
      setUnavailableModal(true);
      return false;
    }
    return true;
  };

  const handleSelectUnit = (unit) => {
    setSelectedUnit(unit);
    setSelectedCat('Todas');
    setView('store');
  };

  const handleSelectCategory = (catName) => {
    setSelectedUnit('Todos');
    setSelectedCat(catName);
    setView('store');
  };

  const handleSearchChange = (val) => {
    setSearch(val);
    if (view === 'home' && val.trim().length > 0) {
      setSelectedUnit('Todos');
      setSelectedCat('Todas');
      setView('store');
    }
  };

  const handleAddItem = (producto, presentacion = null, qty = 1) => {
    if (!verificarPedidosDisponibles()) return;
    cart.addItem(producto, presentacion, qty);
  };

  const handleOpenCart = () => {
    if (!verificarPedidosDisponibles()) return;
    setCartOpen(true);
  };

  const handleViewTrack = () => {
    if (!verificarPedidosDisponibles()) return;
    setView('track');
  };

  const handleCheckout = async (form) => {
    if (!verificarPedidosDisponibles()) return;
    setSubmitting(true);
    try {
      const res = await webApi('/web/pedidos', {
        method: 'POST',
        body: {
          ...form,
          items: cart.items.map((i) => ({
            id_producto: i.id_producto,
            id_presentacion: i.id_presentacion,
            cantidad: i.cantidad,
          })),
        },
      });
      cart.clear();
      setCartOpen(false);
      setLastOrder(res.pedido);
      setView('track');
    } catch (err) {
      window.alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isLicoreriaSelected =
    view === 'store' &&
    (selectedUnit || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .includes('licor');

  return (
    <div className="web-app-shell">
      <NavbarWeb
        empresa={config.empresa}
        unidades={unidades}
        pedidosHabilitados={config.pedidos_web_habilitados}
        cartCount={cart.count}
        cartTotal={cart.total}
        search={search}
        onSearchChange={handleSearchChange}
        selectedUnit={selectedUnit}
        onSelectUnit={handleSelectUnit}
        onGoHome={() => setView('home')}
        onOpenCart={handleOpenCart}
        onViewTrack={handleViewTrack}
        view={view}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Barra llamativa a todo lo ancho de la pantalla (alto 76px) al seleccionar Licorería */}
      {isLicoreriaSelected && (
        <div className="licoreria-alert-bar" role="alert">
          <div className="licoreria-alert-bar__inner">
            <div className="licoreria-alert-bar__badge">+18</div>
            <div className="licoreria-alert-bar__text">
              <strong>⚠️ PROHIBIDA LA VENTA DE BEBIDAS ALCOHÓLICAS A MENORES DE 18 AÑOS (LEY N° 28681)</strong>
              <span>TOMAR BEBIDAS ALCOHÓLICAS EN EXCESO ES DAÑINO · SE EXIGIRÁ DNI AL MOMENTO DE LA ENTREGA</span>
            </div>
          </div>
        </div>
      )}

      <main className="web-app-main">
        {view === 'home' && (
          <HomePage
            carruselSlides={config.carrusel_inicio}
            pedidosHabilitados={config.pedidos_web_habilitados}
            mensajeDeshabilitado={config.mensaje_pedidos_deshabilitados}
            onSelectUnit={handleSelectUnit}
            onSelectCategory={handleSelectCategory}
            onAddItem={handleAddItem}
          />
        )}

        {view === 'store' && (
          <StorefrontPage
            search={search}
            selectedUnit={selectedUnit}
            initialCategory={selectedCat}
            pedidosHabilitados={config.pedidos_web_habilitados}
            mensajeDeshabilitado={config.mensaje_pedidos_deshabilitados}
            onAddItem={handleAddItem}
          />
        )}

        {view === 'track' && <OrderConfirmationPage initialOrder={lastOrder} />}
      </main>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart.items}
        total={cart.total}
        onChangeQty={cart.changeQty}
        onSubmit={handleCheckout}
        submitting={submitting}
        enviosHabilitados={config.envios_domicilio_habilitados !== false}
        mensajeEnviosDeshabilitados={config.mensaje_envios_deshabilitados}
      />

      {unavailableModal && (
        <div className="ml-modal-backdrop" onClick={() => setUnavailableModal(false)}>
          <div className="pe-legal-modal" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="pe-legal-modal__head" style={{ background: '#c62828' }}>
              <h3>⛔ Servicio No Disponible</h3>
              <button className="pe-legal-modal__close" type="button" onClick={() => setUnavailableModal(false)}>
                Cerrar ✕
              </button>
            </div>
            <div className="pe-legal-modal__body">
              <p style={{ fontSize: '1rem', fontWeight: 700 }}>
                No disponible en estos momentos.
              </p>
              <p>{config.mensaje_pedidos_deshabilitados}</p>
              <button
                type="button"
                className="ml-product-card__add-btn"
                style={{ width: '100%' }}
                onClick={() => setUnavailableModal(false)}
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {devToolsBlocked && (
        <div className="security-lock-overlay">
          <div className="security-lock-overlay__card">
            <div style={{ fontSize: '2.6rem' }}>🔒</div>
            <h2>Inspección de Código Bloqueada</h2>
            <p>
              Por seguridad del establecimiento, las herramientas de inspección del navegador están deshabilitadas en este portal. Cierra el panel de inspección para continuar navegando.
            </p>
          </div>
        </div>
      )}

      <FooterWeb
        empresa={config.empresa}
        unidades={unidades}
        onGoHome={() => setView('home')}
        onSelectUnit={handleSelectUnit}
        onViewTrack={handleViewTrack}
      />
    </div>
  );
}
