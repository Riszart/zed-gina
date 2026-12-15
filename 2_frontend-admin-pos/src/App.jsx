import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PosProvider, usePos } from './context/PosContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { LoginPage } from './pages/LoginPage';
import { BusinessDashboardPage } from './pages/BusinessDashboardPage';
import { PosTerminalPage } from './pages/PosTerminalPage';
import { SalesPage } from './pages/SalesPage';
import { WebOrdersPage } from './pages/WebOrdersPage';
import { ClientsCreditPage } from './pages/ClientsCreditPage';
import { ProductsPage } from './pages/ProductsPage';
import { SectionsPage } from './pages/SectionsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { StockPage } from './pages/StockPage';
import { OffersPage } from './pages/OffersPage';
import { WebConfigPage } from './pages/WebConfigPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { CompanyInfoPage } from './pages/CompanyInfoPage';
import { UsersPage } from './pages/UsersPage';
import { AuditPage } from './pages/AuditPage';
import { Button } from './components/common/Button';

const VIEW_META = {
  dashboard: { title: 'Dashboard del Negocio', sub: 'Resumen ejecutivo en tiempo real de ZED-GINA' },
  ventas: { title: 'Ventas (Local y Sitio Web)', sub: 'Gráficas consolidadas, historial POS, anulaciones y ventas online' },
  web_orders: { title: 'Pedidos Online (Web)', sub: 'Verificación de pago y entrega con prioridad de stock local' },
  clientes: { title: 'Clientes y Fiados', sub: 'Cartera de créditos, límites, bloqueos e historial detallado' },
  productos: { title: 'Productos', sub: 'Catálogo maestro, precios, presentaciones y visibilidad web' },
  secciones: { title: 'Unidades de Negocio', sub: 'Agrupan categorías y se muestran en el header de la Tienda Web y en la Caja POS' },
  categorias: { title: 'Categorías', sub: 'Organización de productos por familias para POS y Tienda Web' },
  stock: { title: 'Stock y Lotes', sub: 'Existencias, alertas de stock mínimo, vencimientos FEFO y ajustes' },
  ofertas: { title: 'Ofertas y Campañas', sub: 'Promociones individuales o masivas por categoría, unidad o selección múltiple' },
  web_config: { title: 'Configuración Web', sub: 'Control de pedidos/envíos online y carrusel de portada (Inicio)' },
  compras: { title: 'Compras', sub: 'Registro de ingresos de mercadería, costos y lotes FEFO' },
  proveedores: { title: 'Proveedores', sub: 'Directorio multicanal de proveedores y días de visita/reparto' },
  empresa: { title: 'Info de Empresa', sub: 'Datos comerciales y fiscales del negocio (Exclusivo Dueño)' },
  usuarios: { title: 'Usuarios y Roles (PIN / Clave)', sub: 'Gestión exclusiva del propietario (baja lógica RN-04)' },
  auditoria: { title: 'Auditoría Inmutable', sub: 'Bitácora oficial legible de todos los movimientos del sistema' },
};

function MainShell() {
  const { user, loading, logout } = useAuth();
  const { pedidosWeb } = usePos();
  const { theme, toggleTheme } = useTheme();
  const [view, setView] = useState('dashboard');

  useEffect(() => {
    if (user) {
      setView(user.rol === 'Cajero' ? 'pos' : 'dashboard');
    }
  }, [user]);

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Cargando ZED-GINA SmartPOS...</div>;
  }

  if (!user) {
    return <LoginPage />;
  }

  const esCajero = user.rol === 'Cajero';
  const esDueno = user.rol === 'Dueno';
  const pendientesWeb = pedidosWeb.filter((p) => p.estado !== 'PAGADO_Y_ENTREGADO' && p.estado !== 'CANCELADO').length;

  if (esCajero || view === 'pos') {
    return <PosTerminalPage onExitPos={esCajero ? null : () => setView('dashboard')} />;
  }

  const meta = VIEW_META[view] || VIEW_META.dashboard;

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand" style={{ justifyContent: 'center', padding: '0.9rem 0.75rem' }}>
            <img src="/logo-zedgina.png" alt="ZED-GINA — Tu Bodega de Confianza" style={{ width: '100%', maxWidth: '210px', height: 'auto', borderRadius: '6px' }} />
          </div>

          <nav className="sidebar-nav">
            <div>
              <div className="sidebar-group-label">Principal</div>
              <div className="sidebar-group-list">
                <button type="button" className={`sidebar-item ${view === 'dashboard' ? 'active' : ''}`} onClick={() => setView('dashboard')}>
                  <span className="sidebar-item-left">📊 Dashboard</span>
                </button>
              </div>
            </div>

            <div>
              <div className="sidebar-group-label">Operación y Ventas</div>
              <div className="sidebar-group-list">
                <button type="button" className="sidebar-item" onClick={() => setView('pos')}>
                  <span className="sidebar-item-left">🖥️ Caja Registradora (POS)</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'ventas' ? 'active' : ''}`} onClick={() => setView('ventas')}>
                  <span className="sidebar-item-left">📈 Ventas (Local y Web)</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'web_orders' ? 'active' : ''}`} onClick={() => setView('web_orders')}>
                  <span className="sidebar-item-left">🌐 Pedidos Web</span>
                  {pendientesWeb > 0 && <span className="sidebar-badge">{pendientesWeb}</span>}
                </button>
                <button type="button" className={`sidebar-item ${view === 'clientes' ? 'active' : ''}`} onClick={() => setView('clientes')}>
                  <span className="sidebar-item-left">🤝 Clientes y Fiados</span>
                </button>
              </div>
            </div>

            <div>
              <div className="sidebar-group-label">Catálogo y Tienda Web</div>
              <div className="sidebar-group-list">
                <button type="button" className={`sidebar-item ${view === 'secciones' ? 'active' : ''}`} onClick={() => setView('secciones')}>
                  <span className="sidebar-item-left">🏛️ Unidades de Negocio</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'productos' ? 'active' : ''}`} onClick={() => setView('productos')}>
                  <span className="sidebar-item-left">📦 Productos</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'categorias' ? 'active' : ''}`} onClick={() => setView('categorias')}>
                  <span className="sidebar-item-left">🗂️ Categorías</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'stock' ? 'active' : ''}`} onClick={() => setView('stock')}>
                  <span className="sidebar-item-left">⚖️ Stock y Lotes</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'ofertas' ? 'active' : ''}`} onClick={() => setView('ofertas')}>
                  <span className="sidebar-item-left">🏷️ Ofertas y Campañas</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'web_config' ? 'active' : ''}`} onClick={() => setView('web_config')}>
                  <span className="sidebar-item-left">⚙️ Configuración Web</span>
                </button>
              </div>
            </div>

            <div>
              <div className="sidebar-group-label">Abastecimiento</div>
              <div className="sidebar-group-list">
                <button type="button" className={`sidebar-item ${view === 'compras' ? 'active' : ''}`} onClick={() => setView('compras')}>
                  <span className="sidebar-item-left">🚚 Compras</span>
                </button>
                <button type="button" className={`sidebar-item ${view === 'proveedores' ? 'active' : ''}`} onClick={() => setView('proveedores')}>
                  <span className="sidebar-item-left">🏢 Proveedores</span>
                </button>
              </div>
            </div>

            {esDueno && (
              <div>
                <div className="sidebar-group-label">Gerencia (Exclusivo Dueño)</div>
                <div className="sidebar-group-list">
                  <button type="button" className={`sidebar-item ${view === 'empresa' ? 'active' : ''}`} onClick={() => setView('empresa')}>
                    <span className="sidebar-item-left">🏬 Info de Empresa</span>
                  </button>
                  <button type="button" className={`sidebar-item ${view === 'usuarios' ? 'active' : ''}`} onClick={() => setView('usuarios')}>
                    <span className="sidebar-item-left">👥 Usuarios y PIN</span>
                  </button>
                  <button type="button" className={`sidebar-item ${view === 'auditoria' ? 'active' : ''}`} onClick={() => setView('auditoria')}>
                    <span className="sidebar-item-left">🛡️ Auditoría Inmutable</span>
                  </button>
                </div>
              </div>
            )}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <strong>{user.username}</strong>
            <small>{user.rol}</small>
          </div>
          <Button variant="secondary" block onClick={logout}>Cerrar Sesión</Button>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="workspace-header">
          <div>
            <div className="workspace-title">{meta.title}</div>
            <div className="workspace-sub">{meta.sub}</div>
          </div>
          <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={toggleTheme}>
              {theme === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro'}
            </Button>
            <Button onClick={() => setView('pos')}>🖥️ Ir a Caja Registradora (POS)</Button>
          </div>
        </header>

        <main className="main-content">
          {view === 'dashboard' && <BusinessDashboardPage onNavigate={setView} />}
          {view === 'ventas' && <SalesPage />}
          {view === 'web_orders' && <WebOrdersPage />}
          {view === 'clientes' && <ClientsCreditPage />}
          {view === 'secciones' && <SectionsPage />}
          {view === 'productos' && <ProductsPage />}
          {view === 'categorias' && <CategoriesPage />}
          {view === 'stock' && <StockPage />}
          {view === 'ofertas' && <OffersPage />}
          {view === 'web_config' && <WebConfigPage />}
          {view === 'compras' && <PurchasesPage />}
          {view === 'proveedores' && <SuppliersPage />}
          {view === 'empresa' && esDueno && <CompanyInfoPage />}
          {view === 'usuarios' && esDueno && <UsersPage />}
          {view === 'auditoria' && esDueno && <AuditPage />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
      <AuthProvider>
        <PosProvider>
          <MainShell />
        </PosProvider>
      </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
