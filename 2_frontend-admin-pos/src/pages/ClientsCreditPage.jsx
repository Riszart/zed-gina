import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export function ClientsCreditPage() {
  const { showToast } = useToast();
  const [clientes, setClientes] = useState([]);
  const [historial, setHistorial] = useState(null);
  const [nuevoModalOpen, setNuevoModalOpen] = useState(false);
  const [ventaSeleccionada, setVentaSeleccionada] = useState(null);
  const [form, setForm] = useState({
    documento: '',
    nombre_completo: '',
    telefono: '',
    direccion: '',
    limite_credito: '100.00',
    apto_credito: true,
  });

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/fiados/clientes?incluir_inactivos=1');
      setClientes(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const registrarCliente = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/fiados/clientes', {
        method: 'POST',
        body: { ...form, limite_credito: Number(form.limite_credito) },
      });
      showToast('Cliente fiado registrado.', 'success');
      setNuevoModalOpen(false);
      setForm({
        documento: '',
        nombre_completo: '',
        telefono: '',
        direccion: '',
        limite_credito: '100.00',
        apto_credito: true,
      });
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleApto = async (cli) => {
    try {
      await apiRequest(`/fiados/clientes/${cli.id}`, {
        method: 'PUT',
        body: { apto_credito: !cli.apto_credito },
      });
      showToast(`Estado crediticio de ${cli.nombre_completo} actualizado.`, 'info');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const cambiarLimite = async (cli) => {
    const nuevo = window.prompt(`Nuevo límite de crédito (S/) para ${cli.nombre_completo}:`, cli.limite_credito);
    if (nuevo === null || Number.isNaN(Number(nuevo))) return;
    try {
      await apiRequest(`/fiados/clientes/${cli.id}`, {
        method: 'PUT',
        body: { limite_credito: Number(nuevo) },
      });
      showToast('Límite de crédito actualizado.', 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const verHistorial = async (id) => {
    try {
      const res = await apiRequest(`/fiados/clientes/${id}/historial`);
      setVentaSeleccionada(null);
      setHistorial(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Directorio de Clientes Fiados y Cartera ({clientes.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Control de límites de crédito, bloqueo automático de morosos e historial detallado.
            </p>
          </div>
          <Button onClick={() => setNuevoModalOpen(true)}>+ Nuevo Cliente</Button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Cliente</th><th>DNI / Tel.</th><th>Límite</th><th>Deuda Actual</th><th>Cupo</th><th>Estado Crédito</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {clientes.map((c) => {
              const cupo = Math.max(0, Number(c.limite_credito) - Number(c.saldo_deuda));
              return (
                <tr key={c.id}>
                  <td><strong>{c.nombre_completo}</strong></td>
                  <td>{c.documento || '—'} / {c.telefono || '—'}</td>
                  <td>S/ {Number(c.limite_credito).toFixed(2)}</td>
                  <td style={{ color: Number(c.saldo_deuda) > 0 ? 'var(--color-danger)' : 'inherit', fontWeight: 700 }}>
                    S/ {Number(c.saldo_deuda).toFixed(2)}
                  </td>
                  <td>S/ {cupo.toFixed(2)}</td>
                  <td>
                    <Badge tone={c.apto_credito ? 'success' : 'danger'}>
                      {c.apto_credito ? 'Habilitado' : 'Impedido'}
                    </Badge>
                  </td>
                  <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <Button variant="secondary" onClick={() => verHistorial(c.id)}>Historial</Button>
                    <Button variant="secondary" onClick={() => cambiarLimite(c)}>Límite</Button>
                    <Button variant={c.apto_credito ? 'danger' : 'primary'} onClick={() => toggleApto(c)}>
                      {c.apto_credito ? 'Bloquear' : 'Habilitar'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(historial)}
        title={`Historial de Crédito — ${historial?.nombre_completo || ''}`}
        onClose={() => {
          setHistorial(null);
          setVentaSeleccionada(null);
        }}
      >
        {historial && (
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <div>
              <strong>Deuda vigente:</strong> S/ {Number(historial.saldo_deuda).toFixed(2)} |{' '}
              <strong>Límite:</strong> S/ {Number(historial.limite_credito).toFixed(2)}
            </div>

            <div>
              <h4 style={{ marginBottom: '0.4rem' }}>Consumos al Fiado (clic en "Ver productos" para ver el detalle)</h4>
              <table className="data-table">
                <thead>
                  <tr><th>Boleta</th><th>Fecha</th><th>Total</th><th>Estado</th><th>Detalle</th></tr>
                </thead>
                <tbody>
                  {(historial.ventas || []).map((v) => (
                    <tr key={v.id}>
                      <td><strong>{v.numero_boleta}</strong></td>
                      <td>{new Date(v.fecha).toLocaleDateString('es-PE')}</td>
                      <td>S/ {Number(v.total).toFixed(2)}</td>
                      <td>
                        <Badge tone={v.estado === 'Activa' ? 'success' : 'danger'}>{v.estado}</Badge>
                      </td>
                      <td>
                        <Button
                          variant="secondary"
                          onClick={() => setVentaSeleccionada(ventaSeleccionada?.id === v.id ? null : v)}
                        >
                          {ventaSeleccionada?.id === v.id ? 'Ocultar' : 'Ver productos'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {(!historial.ventas || historial.ventas.length === 0) && (
                    <tr><td colSpan={5}>Sin ventas al crédito registradas.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {ventaSeleccionada && (
              <div className="card" style={{ background: 'var(--color-primary-light)', padding: '0.85rem' }}>
                <div className="section-header" style={{ marginBottom: '0.4rem' }}>
                  <strong>Detalle de Boleta {ventaSeleccionada.numero_boleta}</strong>
                  <Badge tone={ventaSeleccionada.estado === 'Activa' ? 'success' : 'danger'}>
                    {ventaSeleccionada.estado}
                  </Badge>
                </div>
                {ventaSeleccionada.motivo_anulacion && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-danger)', marginBottom: '0.4rem' }}>
                    Motivo anulación: {ventaSeleccionada.motivo_anulacion}
                  </p>
                )}
                <table className="data-table">
                  <thead>
                    <tr><th>Cant.</th><th>Producto</th><th>P. Unit.</th><th>Subtotal</th></tr>
                  </thead>
                  <tbody>
                    {(ventaSeleccionada.detalles || []).map((d) => (
                      <tr key={d.id}>
                        <td>{Number(d.cantidad).toFixed(d.producto?.tipo_unidad === 'Kilogramo' ? 3 : 0)}</td>
                        <td>
                          {d.producto?.nombre || `Producto #${d.id_producto}`}
                          {d.presentacion ? ` (${d.presentacion.nombre_presentacion})` : ''}
                        </td>
                        <td>S/ {Number(d.precio_unitario).toFixed(2)}</td>
                        <td><strong>S/ {Number(d.subtotal).toFixed(2)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div>
              <h4 style={{ marginBottom: '0.4rem' }}>Abonos / Amortizaciones Realizadas</h4>
              <table className="data-table">
                <thead><tr><th>Fecha</th><th>Método</th><th>Monto</th><th>Obs.</th></tr></thead>
                <tbody>
                  {(historial.abonos || []).map((a) => (
                    <tr key={a.id}>
                      <td>{new Date(a.fecha).toLocaleDateString('es-PE')}</td>
                      <td>{a.metodo_pago}</td>
                      <td>S/ {Number(a.monto).toFixed(2)}</td>
                      <td>{a.observacion || '—'}</td>
                    </tr>
                  ))}
                  {(!historial.abonos || historial.abonos.length === 0) && (
                    <tr><td colSpan={4}>Sin abonos registrados.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={nuevoModalOpen} title="Registrar Cliente y Línea de Crédito" onClose={() => setNuevoModalOpen(false)}>
        <form onSubmit={registrarCliente} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input label="DNI / Documento" value={form.documento} onChange={(e) => setForm({ ...form, documento: e.target.value })} />
          <Input label="Nombre Completo *" value={form.nombre_completo} onChange={(e) => setForm({ ...form, nombre_completo: e.target.value })} required />
          <Input label="Teléfono" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
          <Input label="Dirección" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
          <Input type="number" step="0.10" label="Límite de Crédito (S/)" value={form.limite_credito} onChange={(e) => setForm({ ...form, limite_credito: e.target.value })} required />
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setNuevoModalOpen(false)}>Cancelar</Button>
            <Button type="submit">Registrar Cliente</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
