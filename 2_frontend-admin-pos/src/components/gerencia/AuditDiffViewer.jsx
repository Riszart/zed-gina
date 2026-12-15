import { useState } from 'react';
import { Badge } from '../common/Badge';

const TABLA_LABELS = {
  ventas: { nombre: 'Ventas POS', icono: '🧾' },
  productos: { nombre: 'Productos', icono: '📦' },
  ofertas: { nombre: 'Ofertas', icono: '🏷️' },
  clientes: { nombre: 'Clientes / Fiados', icono: '🤝' },
  abonos_credito: { nombre: 'Abonos de Crédito', icono: '💵' },
  ajustes_inventario: { nombre: 'Ajustes de Stock', icono: '⚖️' },
  compras: { nombre: 'Compras', icono: '🚚' },
  proveedores: { nombre: 'Proveedores', icono: '🏢' },
  pedidos_web: { nombre: 'Pedidos Web', icono: '🌐' },
  turnos_caja: { nombre: 'Turnos de Caja', icono: '🖥️' },
  usuarios: { nombre: 'Usuarios', icono: '👤' },
};

const CAMPO_LABELS = {
  numero_boleta: 'N° de Boleta',
  total: 'Total (S/)',
  metodo_pago: 'Método de Pago',
  metodo_pago_real: 'Método Cobrado',
  id_cliente: 'Cliente ID',
  stock: 'Stock',
  precio_venta: 'Precio de Venta (S/)',
  precio_costo: 'Precio de Costo (S/)',
  precio_oferta: 'Precio Oferta (S/)',
  titulo: 'Título de Oferta',
  motivo: 'Motivo',
  motivo_anulacion: 'Motivo Anulación',
  apto_credito: 'Apto para Crédito',
  limite_credito: 'Límite de Crédito (S/)',
  saldo_deuda: 'Saldo de Deuda (S/)',
  abono: 'Monto Abonado (S/)',
  estado: 'Estado',
  activo: 'Estado Activo',
  rol: 'Rol',
  username: 'Usuario',
  monto_inicial: 'Fondo Inicial (S/)',
  efectivo_esperado: 'Efectivo Esperado (S/)',
  monto_efectivo_contado: 'Efectivo Contado (S/)',
  diferencia: 'Diferencia Arqueo (S/)',
  alcance: 'Alcance Campaña',
  tipo_descuento: 'Tipo Descuento',
  valor_descuento: 'Valor Descuento',
  productos_afectados: 'Productos Afectados',
  fecha_inicio: 'Fecha Inicio',
  fecha_fin: 'Fecha Fin',
  cantidad_minima: 'Cantidad Mínima',
  tipo: 'Tipo de Ajuste',
};

const IGNORAR_CAMPOS = new Set(['created_at', 'updated_at', 'creado_por', 'id']);

function formatVal(key, val) {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Sí' : 'No';
  if (key === 'apto_credito' || key === 'activo') {
    return val === true || val === 1 || val === '1' ? 'Sí (Habilitado)' : 'No (Bloqueado)';
  }
  if (['total', 'precio_venta', 'precio_costo', 'precio_oferta', 'limite_credito', 'saldo_deuda', 'abono', 'monto_inicial', 'efectivo_esperado', 'monto_efectivo_contado', 'diferencia'].includes(key)) {
    const num = Number(val);
    if (!Number.isNaN(num)) return `S/ ${num.toFixed(2)}`;
  }
  return String(val);
}

export function AuditDiffViewer({ logs }) {
  const [openRawId, setOpenRawId] = useState(null);

  if (!logs || logs.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
        No hay registros de auditoría que coincidan con los filtros seleccionados.
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      {logs.map((log) => {
        const meta = TABLA_LABELS[log.tabla] || { nombre: log.tabla, icono: '📌' };
        const esAnulacion = log.valor_nuevo?.estado === 'Anulada';
        const accionLabel = esAnulacion
          ? 'Anulación'
          : log.accion === 'INSERT'
          ? 'Nuevo Registro'
          : log.accion === 'UPDATE'
          ? 'Modificación'
          : 'Eliminación';
        const accionTone = esAnulacion
          ? 'danger'
          : log.accion === 'INSERT'
          ? 'success'
          : 'warning';

        const antes = log.valor_anterior && typeof log.valor_anterior === 'object' ? log.valor_anterior : {};
        const despues = log.valor_nuevo && typeof log.valor_nuevo === 'object' ? log.valor_nuevo : {};
        const keys = Array.from(new Set([...Object.keys(antes), ...Object.keys(despues)])).filter(
          (k) => !IGNORAR_CAMPOS.has(k)
        );

        return (
          <div
            key={log.id}
            className="card"
            style={{
              padding: '0.9rem 1rem',
              borderLeft: `4px solid ${
                accionTone === 'danger'
                  ? 'var(--color-danger)'
                  : accionTone === 'success'
                  ? 'var(--color-success)'
                  : 'var(--color-gold)'
              }`,
            }}
          >
            <div className="section-header" style={{ marginBottom: '0.45rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1.15rem' }}>{meta.icono}</span>
                <strong>{meta.nombre}</strong>
                {log.id_registro && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    (Ref. #{log.id_registro})
                  </span>
                )}
                <Badge tone={accionTone}>{accionLabel}</Badge>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <span>👤 <strong>{log.usuario?.username || 'Sistema'}</strong></span>
                <span>🕒 {new Date(log.fecha_hora).toLocaleString('es-PE')}</span>
              </div>
            </div>

            <div style={{ fontSize: '0.88rem', marginBottom: '0.6rem', color: 'var(--color-text)' }}>
              {log.descripcion}
            </div>

            {keys.length > 0 && (
              <div style={{ background: 'var(--color-bg)', borderRadius: '6px', padding: '0.55rem 0.75rem' }}>
                <table className="data-table" style={{ fontSize: '0.82rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '0.35rem 0.5rem' }}>Dato / Campo</th>
                      {Object.keys(antes).length > 0 && (
                        <th style={{ padding: '0.35rem 0.5rem' }}>Valor Anterior</th>
                      )}
                      <th style={{ padding: '0.35rem 0.5rem' }}>
                        {Object.keys(antes).length > 0 ? 'Valor Nuevo' : 'Valor Registrado'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((k) => (
                      <tr key={k}>
                        <td style={{ padding: '0.35rem 0.5rem', fontWeight: 600 }}>
                          {CAMPO_LABELS[k] || k}
                        </td>
                        {Object.keys(antes).length > 0 && (
                          <td style={{ padding: '0.35rem 0.5rem', color: 'var(--color-danger)', textDecoration: 'line-through' }}>
                            {formatVal(k, antes[k])}
                          </td>
                        )}
                        <td style={{ padding: '0.35rem 0.5rem', color: 'var(--color-accent-text)', fontWeight: 700 }}>
                          {formatVal(k, despues[k])}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ marginTop: '0.45rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setOpenRawId(openRawId === log.id ? null : log.id)}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.76rem',
                  textDecoration: 'underline',
                }}
              >
                {openRawId === log.id ? 'Ocultar detalle técnico JSON' : 'Ver detalle técnico JSON'}
              </button>
              {openRawId === log.id && (
                <pre
                  style={{
                    textAlign: 'left',
                    marginTop: '0.4rem',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.74rem',
                    background: '#1e241d',
                    color: '#e5f2e3',
                    padding: '0.6rem',
                    borderRadius: '6px',
                    overflowX: 'auto',
                  }}
                >
                  {JSON.stringify({ antes: log.valor_anterior, despues: log.valor_nuevo }, null, 2)}
                </pre>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
