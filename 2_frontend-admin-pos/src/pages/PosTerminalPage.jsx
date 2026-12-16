import { useCallback, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePos } from '../context/PosContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { usePosCart } from '../hooks/usePosCart';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { apiRequest } from '../api/client';
import { DigitalVerifyCheck } from '../components/pos/DigitalVerifyCheck';
import { FiadoValidatorBox } from '../components/pos/FiadoValidatorBox';
import { ReceiptPreviewModal } from '../components/pos/ReceiptPreviewModal';
import { WebOrderDrawer } from '../components/pos/WebOrderDrawer';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export function PosTerminalPage({ onExitPos }) {
  const { user, logout } = useAuth();
  const { turnoActivo, productos, unidades, clientes, pedidosWeb, cargarDatosPos } = usePos();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const cart = usePosCart();
  const searchRef = useRef(null);

  const [query, setQuery] = useState('');
  const [unidadFilter, setUnidadFilter] = useState('Todos');
  const [selectedLineKey, setSelectedLineKey] = useState(null);
  const [numBuffer, setNumBuffer] = useState('');

  // Payment screen state (Caja style)
  const [payOpen, setPayOpen] = useState(false);
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [montoMixtoEfectivo, setMontoMixtoEfectivo] = useState('');
  const [appDigital, setAppDigital] = useState('Yape');
  const [verificadoDigital, setVerificadoDigital] = useState(false);
  const [referenciaDigital, setReferenciaDigital] = useState('');
  const [clienteId, setClienteId] = useState('');

  // Auxiliary modals
  const [receipt, setReceipt] = useState(null);
  const [webOpen, setWebOpen] = useState(false);
  const [abonoOpen, setAbonoOpen] = useState(false);
  const [arqueoOpen, setArqueoOpen] = useState(false);
  const [montoApertura, setMontoApertura] = useState('100.00');
  const [montoContado, setMontoContado] = useState('');
  const [abonoForm, setAbonoForm] = useState({ id_cliente: '', monto: '', metodo_pago: 'Efectivo', observacion: '' });

  const filteredProducts = useMemo(() => {
    const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const q = norm(query);
    const targetUnit = norm(unidadFilter);
    return productos.filter((p) => {
      const catName = norm(p.categoria?.nombre);
      const unitName = norm(p.categoria?.unidad_negocio?.nombre);
      const matchUnidad =
        unidadFilter === 'Todos' ||
        unitName === targetUnit ||
        (targetUnit.startsWith('helader') && catName.includes('helado'));
      const matchQuery = !q || norm(p.nombre).includes(q) || (p.codigo_barras || '').toLowerCase().includes(q);
      return matchUnidad && matchQuery;
    });
  }, [productos, query, unidadFilter]);

  const handleAddProduct = useCallback(
    (producto, presentacion = null) => {
      const defaultQty = !presentacion && producto.tipo_unidad === 'Kilogramo' ? 0.5 : 1;
      cart.addItem(producto, presentacion, defaultQty);
      setSelectedLineKey(`${producto.id}-${presentacion ? presentacion.id : 'base'}`);
      setNumBuffer('');
    },
    [cart]
  );

  useBarcodeScanner(
    useCallback(
      (code) => {
        const found = productos.find((p) => p.codigo_barras === code);
        if (found) {
          handleAddProduct(found, null);
          showToast(`Escaneado: ${found.nombre}`, 'info');
        }
      },
      [productos, handleAddProduct, showToast]
    )
  );

  // Caja Numpad logic for selected cart line
  const handleNumpad = (key) => {
    const targetKey = selectedLineKey || cart.items[cart.items.length - 1]?.key;
    if (!targetKey) return;

    if (key === 'DEL') {
      cart.removeItem(targetKey);
      setSelectedLineKey(null);
      setNumBuffer('');
      return;
    }
    if (key === 'C') {
      setNumBuffer('');
      return;
    }
    if (key === 'BS') {
      const next = numBuffer.slice(0, -1);
      setNumBuffer(next);
      if (next && Number(next) > 0) cart.updateCantidad(targetKey, Number(next));
      return;
    }
    const next = numBuffer + key;
    setNumBuffer(next);
    const parsed = Number(next);
    if (!Number.isNaN(parsed) && parsed > 0) {
      cart.updateCantidad(targetKey, parsed);
    }
  };

  const abrirPantallaPago = useCallback(() => {
    if (!turnoActivo) {
      showToast('Debes abrir un turno de caja primero.', 'error');
      return;
    }
    if (cart.items.length === 0) {
      showToast('Agrega al menos un producto al carrito.', 'error');
      return;
    }
    setMontoRecibido(String(cart.totals.total.toFixed(2)));
    setPayOpen(true);
  }, [turnoActivo, cart.items.length, cart.totals.total, showToast]);

  useKeyboardShortcuts(
    useMemo(
      () => ({
        F2: () => searchRef.current?.focus(),
        F12: () => abrirPantallaPago(),
      }),
      [abrirPantallaPago]
    )
  );

  const validarVenta = async () => {
    const payload = {
      id_turno: turnoActivo.id,
      metodo_pago: metodoPago,
      id_cliente: metodoPago === 'Crédito' ? Number(clienteId) : null,
      items: cart.items.map((i) => ({
        id_producto: i.id_producto,
        id_presentacion: i.id_presentacion,
        cantidad: i.cantidad,
      })),
    };

    if (metodoPago === 'Efectivo') {
      payload.pagos = [{
        metodo_pago: 'Efectivo',
        monto: cart.totals.total,
        monto_recibido: Number(montoRecibido || cart.totals.total),
      }];
    } else if (metodoPago === 'Billetera Digital') {
      payload.pagos = [{
        metodo_pago: appDigital,
        monto: cart.totals.total,
        verificado_digital: verificadoDigital,
        referencia_operacion: referenciaDigital || null,
      }];
    } else if (metodoPago === 'Mixto') {
      const parteEfec = Number(Number(montoMixtoEfectivo || 0).toFixed(2));
      const parteDig = Number((cart.totals.total - parteEfec).toFixed(2));
      if (parteEfec <= 0 || parteDig <= 0) {
        showToast('En Pago Mixto, el monto en efectivo debe ser mayor a 0 y menor al total.', 'error');
        return;
      }
      payload.pagos = [
        { metodo_pago: 'Efectivo', monto: parteEfec, monto_recibido: parteEfec },
        {
          metodo_pago: appDigital,
          monto: parteDig,
          verificado_digital: verificadoDigital,
          referencia_operacion: referenciaDigital || null,
        },
      ];
    }

    try {
      const res = await apiRequest('/pos/ventas', { method: 'POST', body: payload });
      setPayOpen(false);
      setReceipt({
        ...res,
        items: cart.items.map((i) => ({
          nombre: i.nombre,
          presentacion_nombre: i.presentacion_nombre,
          tipo_unidad: i.tipo_unidad,
          cantidad: i.cantidad,
          precio_unitario: i.precio_unitario,
          subtotal: Number((i.cantidad * i.precio_unitario).toFixed(2)),
        })),
      });
      cart.clearCart();
      setSelectedLineKey(null);
      setNumBuffer('');
      setMontoRecibido('');
      setMontoMixtoEfectivo('');
      setVerificadoDigital(false);
      setReferenciaDigital('');
      showToast(`Boleta ${res.numero_boleta} emitida con éxito.`, 'success');
      cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const abrirTurno = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/turnos/abrir', { method: 'POST', body: { monto_inicial: montoApertura } });
      showToast('Turno de caja abierto.', 'success');
      cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const cerrarTurno = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/turnos/${turnoActivo.id}/cerrar`, {
        method: 'POST',
        body: { monto_efectivo_contado: montoContado },
      });
      showToast(`Turno cerrado. Diferencia: S/ ${Number(res.data.diferencia).toFixed(2)}`, 'success');
      setArqueoOpen(false);
      cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const cobrarAbono = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/fiados/abonos', {
        method: 'POST',
        body: { ...abonoForm, id_turno: turnoActivo.id },
      });
      showToast('Abono registrado e ingresado a caja de hoy.', 'success');
      setAbonoOpen(false);
      setAbonoForm({ id_cliente: '', monto: '', metodo_pago: 'Efectivo', observacion: '' });
      cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const getEmoji = (cat) => {
    const c = (cat || '').toLowerCase();
    if (c.includes('cerveza') || c.includes('licor')) return '🍺';
    if (c.includes('bebida')) return '🥤';
    if (c.includes('lácteo') || c.includes('lacteo')) return '🥛';
    if (c.includes('helado')) return '🍦';
    if (c.includes('útil') || c.includes('util')) return '📓';
    if (c.includes('golosina') || c.includes('snack')) return '🍫';
    return '🛒';
  };

  const pendientesWeb = pedidosWeb.filter((p) => p.estado !== 'PAGADO_Y_ENTREGADO' && p.estado !== 'CANCELADO').length;
  const vueltoEfectivo = Math.max(0, Number(montoRecibido || 0) - cart.totals.total);
  const saldoMixtoDigital = Math.max(0, Number((cart.totals.total - Number(montoMixtoEfectivo || 0)).toFixed(2)));
  const clienteSeleccionado = clientes.find((c) => String(c.id) === String(clienteId));

  return (
    <div className="pos-pos-shell">
      {/* Barra Superior estilo Caja POS */}
      <header className="pos-pos-topbar">
        <div className="pos-pos-brand">
          <img src="/logo-zedgina.png" alt="ZED-GINA" style={{ height: '32px', width: 'auto', borderRadius: '4px' }} />
          <span className="pos-pos-chip">👤 {user?.username} ({user?.rol})</span>
          {turnoActivo && <span className="pos-pos-chip">🟢 Turno #{turnoActivo.id}</span>}
        </div>
        <div className="pos-pos-actions">
          {turnoActivo && (
            <>
              <button type="button" className="pos-pos-topbtn gold" onClick={() => setWebOpen(true)}>
                🌐 Pedidos Web ({pendientesWeb})
              </button>
              <button type="button" className="pos-pos-topbtn" onClick={() => setAbonoOpen(true)}>
                💵 Cobrar Abono
              </button>
              <button type="button" className="pos-pos-topbtn" onClick={() => setArqueoOpen(true)}>
                📊 Arqueo / Cerrar Caja
              </button>
            </>
          )}
          {onExitPos && (
            <button type="button" className="pos-pos-topbtn" onClick={onExitPos}>
              ← Volver al Panel
            </button>
          )}
          <button type="button" className="pos-pos-topbtn" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️ Claro' : '🌙 Oscuro'}
          </button>
          <button type="button" className="pos-pos-topbtn" onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      {!turnoActivo ? (
        <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px' }}>
            <h2 style={{ marginBottom: '0.35rem', color: 'var(--color-accent-text)' }}>Apertura de Sesión de Caja</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Ingresa el efectivo inicial en gaveta para iniciar el turno en ZED-GINA — Tu Bodega de Confianza.
            </p>
            <form onSubmit={abrirTurno} style={{ display: 'grid', gap: '0.85rem' }}>
              <Input
                type="number"
                step="0.10"
                label="Fondo inicial de caja (S/)"
                value={montoApertura}
                onChange={(e) => setMontoApertura(e.target.value)}
                required
              />
              <Button type="submit" block>Abrir Sesión de Caja</Button>
            </form>
          </div>
        </div>
      ) : (
        <div className="pos-pos-body">
          {/* PANEL IZQUIERDO CAJA: Ticket + Totales + Teclado Numérico */}
          <section className="pos-left-pane">
            <div className="pos-order-lines">
              {cart.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🧾</div>
                  <strong>Orden vacía</strong>
                  <p style={{ fontSize: '0.84rem', marginTop: '0.25rem' }}>
                    Selecciona productos a la derecha o escanea un código de barras (F2).
                  </p>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.key}
                    className={`pos-order-line ${selectedLineKey === item.key ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedLineKey(item.key);
                      setNumBuffer('');
                    }}
                  >
                    <div>
                      <div className="pos-order-line-name">{item.nombre}</div>
                      <div className="pos-order-line-meta">
                        <strong>{item.cantidad}</strong> {item.presentacion_nombre} × S/ {item.precio_unitario.toFixed(2)}
                      </div>
                    </div>
                    <div className="pos-order-line-total">
                      S/ {(item.cantidad * item.precio_unitario).toFixed(2)}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pos-summary-box">
              <div className="pos-summary-row">
                <span>Subtotal Base (IGV inc.):</span>
                <span>S/ {cart.totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="pos-summary-row">
                <span>IGV Informativo (18%):</span>
                <span>S/ {cart.totals.igv.toFixed(2)}</span>
              </div>
              <div className="pos-summary-total">
                <span>Total</span>
                <span>S/ {cart.totals.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Control Pad + Numpad estilo Caja */}
            <div className="pos-control-pad">
              <div className="pos-action-col">
                <button
                  type="button"
                  className="pos-customer-btn"
                  onClick={() => {
                    setMetodoPago('Crédito');
                    abrirPantallaPago();
                  }}
                >
                  👤 {clienteSeleccionado ? clienteSeleccionado.nombre_completo : 'Cliente / Fiado'}
                </button>
                <button
                  type="button"
                  className="pos-pay-btn"
                  disabled={cart.items.length === 0}
                  onClick={abrirPantallaPago}
                >
                  <span>💳 PAGO</span>
                  <small style={{ fontSize: '0.75rem', fontWeight: 600 }}>Atajo F12</small>
                </button>
              </div>

              <div className="pos-numpad">
                {['1', '2', '3', 'C', '4', '5', '6', 'BS', '7', '8', '9', 'DEL', '0', '.', '0.5', '1'].map((k, idx) => {
                  const isLastOne = idx === 15;
                  const label = k === 'BS' ? '⌫' : k === 'DEL' ? 'Quitar' : isLastOne ? '+1' : k;
                  return (
                    <button
                      key={`${k}-${idx}`}
                      type="button"
                      className={`pos-num-key ${k === 'DEL' ? 'danger' : ['C', 'BS'].includes(k) || isLastOne ? 'mode' : ''}`}
                      onClick={() => {
                        if (isLastOne) {
                          const targetKey = selectedLineKey || cart.items[cart.items.length - 1]?.key;
                          const item = cart.items.find((i) => i.key === targetKey);
                          if (item) cart.updateCantidad(targetKey, Number((item.cantidad + 1).toFixed(3)));
                        } else if (k === '0.5') {
                          const targetKey = selectedLineKey || cart.items[cart.items.length - 1]?.key;
                          if (targetKey) cart.updateCantidad(targetKey, 0.5);
                        } else {
                          handleNumpad(k);
                        }
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* PANEL DERECHO CAJA: Categorías + Buscador + Grilla Táctil */}
          <section className="pos-right-pane">
            <div className="pos-catalog-bar">
              <div className="pills-row">
                {['Todos', ...(unidades || []).map((x) => x.nombre)].map((u) => (
                  <button
                    key={u}
                    type="button"
                    className={`pill-btn ${unidadFilter === u ? 'active' : ''}`}
                    onClick={() => setUnidadFilter(u)}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <input
                ref={searchRef}
                className="field-input"
                style={{ maxWidth: '330px' }}
                placeholder="🔍 Buscar producto o código de barras (F2)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="pos-products-grid">
              {filteredProducts.map((p) => {
                const oferta = p.ofertas_vigentes?.[0];
                const precio = oferta ? Math.min(Number(p.precio_venta), Number(oferta.precio_oferta)) : Number(p.precio_venta);
                const stockNum = Number(p.stock ?? 0);
                const stockMin = Number(p.stock_minimo ?? 0);
                const sinStock = stockNum <= 0;
                const stockBajo = !sinStock && stockNum <= stockMin;
                const unidadTxt = p.tipo_unidad === 'Kilogramo' ? 'kg' : 'u.';
                const stockFmt = stockNum.toFixed(p.tipo_unidad === 'Kilogramo' ? 2 : 0);

                return (
                  <div
                    key={p.id}
                    className={`pos-product-tile ${sinStock ? 'is-out' : stockBajo ? 'is-low' : ''}`}
                    onClick={() => !sinStock && handleAddProduct(p, null)}
                    title={sinStock ? 'Producto sin stock' : stockBajo ? 'Aviso: Stock bajo' : p.nombre}
                  >
                    <div>
                      <div className="pos-product-top">
                        {sinStock ? (
                          <span className="pos-stock-pill out">SIN STOCK</span>
                        ) : stockBajo ? (
                          <span className="pos-stock-pill low">STOCK BAJO</span>
                        ) : (
                          <span className="pos-stock-pill ok">DISPONIBLE</span>
                        )}
                        {oferta && !sinStock && <span className="pos-offer-pill">OFERTA</span>}
                        <span className="pos-price-tag">S/ {precio.toFixed(2)}</span>
                        {p.imagen_url ? (
                          <img src={p.imagen_url} alt={p.nombre} />
                        ) : (
                          <span>{getEmoji(p.categoria?.nombre)}</span>
                        )}
                      </div>
                      <div className="pos-product-info">
                        <div className="pos-product-name">{p.nombre}</div>
                        <div className={`pos-product-stock ${sinStock ? 'out' : stockBajo ? 'low' : 'ok'}`}>
                          {sinStock
                            ? 'Sin stock (0)'
                            : stockBajo
                            ? `Bajo stock: ${stockFmt} ${unidadTxt}`
                            : `Stock: ${stockFmt} ${unidadTxt}`}
                        </div>
                      </div>
                    </div>
                    {p.presentaciones?.length > 0 && (
                      <div className="pos-pack-bar" onClick={(e) => e.stopPropagation()}>
                        {p.presentaciones.map((pres) => (
                          <button
                            key={pres.id}
                            type="button"
                            className="pos-pack-btn"
                            disabled={sinStock}
                            onClick={() => !sinStock && handleAddProduct(p, pres)}
                          >
                            {pres.nombre_presentacion} (S/ {Number(pres.precio_venta).toFixed(2)})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* PANTALLA DE PAGO ESTILO CAJA */}
      {payOpen && (
        <div className="pos-payment-overlay" onClick={() => setPayOpen(false)}>
          <div className="pos-payment-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pos-payment-header">
              <h3>Validar Pago — ZED-GINA — Tu Bodega de Confianza</h3>
              <Button variant="secondary" onClick={() => setPayOpen(false)}>← Volver al Ticket</Button>
            </div>
            <div className="pos-payment-grid">
              <div className="pos-payment-methods">
                {[
                  { id: 'Efectivo', label: '💵 Efectivo' },
                  { id: 'Billetera Digital', label: '📱 Yape / Plin' },
                  { id: 'Mixto', label: '🔀 Pago Mixto' },
                  { id: 'Crédito', label: '📒 Fiado (Crédito)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`pos-method-btn ${metodoPago === m.id ? 'active' : ''}`}
                    onClick={() => setMetodoPago(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="pos-payment-main">
                <div className="pos-big-amount">
                  <span>TOTAL A COBRAR</span>
                  <strong>S/ {cart.totals.total.toFixed(2)}</strong>
                </div>

                {metodoPago === 'Efectivo' && (
                  <>
                    <div className="pos-quick-bills">
                      <button type="button" className="pos-bill-btn" onClick={() => setMontoRecibido(cart.totals.total.toFixed(2))}>
                        Exacto
                      </button>
                      {[10, 20, 50, 100].map((bill) => (
                        <button key={bill} type="button" className="pos-bill-btn" onClick={() => setMontoRecibido(String(bill))}>
                          S/ {bill}
                        </button>
                      ))}
                    </div>
                    <Input
                      type="number"
                      step="0.10"
                      label="Efectivo Recibido (S/)"
                      value={montoRecibido}
                      onChange={(e) => setMontoRecibido(e.target.value)}
                    />
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-accent-text)' }}>
                      Vuelto a entregar: S/ {vueltoEfectivo.toFixed(2)}
                    </div>
                  </>
                )}

                {metodoPago === 'Billetera Digital' && (
                  <DigitalVerifyCheck
                    appDigital={appDigital}
                    onChangeApp={setAppDigital}
                    verificado={verificadoDigital}
                    onChangeVerificado={setVerificadoDigital}
                    referencia={referenciaDigital}
                    onChangeReferencia={setReferenciaDigital}
                  />
                )}

                {metodoPago === 'Mixto' && (
                  <div style={{ display: 'grid', gap: '0.6rem' }}>
                    <Input
                      type="number"
                      step="0.10"
                      label="Parte en Efectivo (S/)"
                      value={montoMixtoEfectivo}
                      onChange={(e) => setMontoMixtoEfectivo(e.target.value)}
                    />
                    <div style={{ fontWeight: 700, color: 'var(--color-accent-text)' }}>
                      Saldo por {appDigital}: S/ {saldoMixtoDigital.toFixed(2)}
                    </div>
                    <DigitalVerifyCheck
                      appDigital={appDigital}
                      onChangeApp={setAppDigital}
                      verificado={verificadoDigital}
                      onChangeVerificado={setVerificadoDigital}
                      referencia={referenciaDigital}
                      onChangeReferencia={setReferenciaDigital}
                    />
                  </div>
                )}

                {metodoPago === 'Crédito' && (
                  <FiadoValidatorBox
                    clientes={clientes}
                    selectedId={clienteId}
                    onChangeId={setClienteId}
                    totalVenta={cart.totals.total}
                  />
                )}

                <Button block onClick={validarVenta} style={{ padding: '0.85rem', fontSize: '1rem' }}>
                  ✓ VALIDAR Y EMITIR BOLETA
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReceiptPreviewModal receipt={receipt} onClose={() => setReceipt(null)} />
      <WebOrderDrawer open={webOpen} onClose={() => setWebOpen(false)} pedidos={pedidosWeb} onRefresh={cargarDatosPos} />

      <Modal open={abonoOpen} title="Cobrar Abono / Amortización de Fiado" onClose={() => setAbonoOpen(false)}>
        <form onSubmit={cobrarAbono} style={{ display: 'grid', gap: '0.75rem' }}>
          <div className="field-group">
            <label className="field-label">Cliente con deuda</label>
            <select
              className="field-input"
              value={abonoForm.id_cliente}
              onChange={(e) => setAbonoForm({ ...abonoForm, id_cliente: e.target.value })}
              required
            >
              <option value="">-- Seleccionar --</option>
              {clientes.filter((c) => Number(c.saldo_deuda) > 0).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre_completo} (Deuda: S/ {Number(c.saldo_deuda).toFixed(2)})
                </option>
              ))}
            </select>
          </div>
          <Input type="number" step="0.10" label="Monto a abonar (S/)" value={abonoForm.monto} onChange={(e) => setAbonoForm({ ...abonoForm, monto: e.target.value })} required />
          <div className="field-group">
            <label className="field-label">Método de Pago</label>
            <select className="field-input" value={abonoForm.metodo_pago} onChange={(e) => setAbonoForm({ ...abonoForm, metodo_pago: e.target.value })}>
              <option value="Efectivo">Efectivo</option>
              <option value="Yape">Yape</option>
              <option value="Plin">Plin</option>
            </select>
          </div>
          <Input label="Observación" value={abonoForm.observacion} onChange={(e) => setAbonoForm({ ...abonoForm, observacion: e.target.value })} />
          <Button type="submit" block>Registrar Abono</Button>
        </form>
      </Modal>

      <Modal open={arqueoOpen} title={`Arqueo y Cierre de Turno #${turnoActivo?.id || ''}`} onClose={() => setArqueoOpen(false)}>
        {turnoActivo && (
          <>
            <div style={{ display: 'grid', gap: '0.45rem', marginBottom: '0.85rem' }}>
              <div>Fondo Inicial: <strong>S/ {Number(turnoActivo.monto_inicial).toFixed(2)}</strong></div>
              <div>Efectivo Esperado por Ventas/Abonos: <strong>S/ {Number(turnoActivo.total_efectivo_esp).toFixed(2)}</strong></div>
              <div>Total Esperado en Caja Física: <strong>S/ {(Number(turnoActivo.monto_inicial) + Number(turnoActivo.total_efectivo_esp)).toFixed(2)}</strong></div>
              <div>Saldo Digital (Yape/Plin): <strong>S/ {Number(turnoActivo.total_digital_esp).toFixed(2)}</strong></div>
            </div>
            <form onSubmit={cerrarTurno} style={{ display: 'grid', gap: '0.75rem' }}>
              <Input
                type="number"
                step="0.10"
                label="Efectivo Físico Contado al Cierre (S/)"
                value={montoContado}
                onChange={(e) => setMontoContado(e.target.value)}
                required
              />
              <Button type="submit" variant="danger" block>Cerrar Turno y Guardar Arqueo</Button>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
