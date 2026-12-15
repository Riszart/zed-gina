import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { usePos } from '../../context/PosContext';

export function ReceiptPreviewModal({ receipt, onClose }) {
  const { empresa: empresaCtx } = usePos();
  if (!receipt) return null;

  const emp = receipt.empresa || empresaCtx || {};
  const items = receipt.items || [];
  const nombreComercial = emp.nombre_comercial || 'ZED-GINA — TU BODEGA DE CONFIANZA';
  const tieneRuc = emp.tiene_ruc !== false && Boolean(emp.ruc);

  return (
    <Modal open={Boolean(receipt)} title={`Boleta Interna ${receipt.numero_boleta}`} onClose={onClose}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', display: 'grid', gap: '0.4rem' }}>
        <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '0.96rem' }}>
          {nombreComercial.toUpperCase()}
        </div>
        {emp.razon_social && emp.razon_social.toLowerCase() !== nombreComercial.toLowerCase() && (
          <div style={{ textAlign: 'center', fontSize: '0.78rem' }}>{emp.razon_social}</div>
        )}
        {tieneRuc && (
          <div style={{ textAlign: 'center', fontSize: '0.8rem', fontWeight: 700 }}>
            RUC: {emp.ruc}
          </div>
        )}
        {emp.direccion && (
          <div style={{ textAlign: 'center', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
            {emp.direccion}
          </div>
        )}
        {emp.telefono && (
          <div style={{ textAlign: 'center', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
            Tel: {emp.telefono}
          </div>
        )}
        <div style={{ textAlign: 'center', fontWeight: 700, marginTop: '0.2rem' }}>
          BOLETA DE CONTROL INTERNO: {receipt.numero_boleta}
        </div>
        {receipt.fecha && (
          <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
            Fecha: {receipt.fecha}
          </div>
        )}
        <hr />

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px dashed var(--color-border)', textAlign: 'left' }}>
              <th style={{ padding: '0.25rem 0' }}>Cant.</th>
              <th style={{ padding: '0.25rem 0' }}>Producto</th>
              <th style={{ padding: '0.25rem 0', textAlign: 'right' }}>P.U.</th>
              <th style={{ padding: '0.25rem 0', textAlign: 'right' }}>Importe</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={idx} style={{ borderBottom: '1px dotted #d1d5db' }}>
                <td style={{ padding: '0.3rem 0.2rem 0.3rem 0', verticalAlign: 'top' }}>
                  {Number(it.cantidad).toFixed(it.tipo_unidad === 'Kilogramo' ? 3 : 0)}
                </td>
                <td style={{ padding: '0.3rem 0.25rem 0.3rem 0' }}>
                  {it.nombre}
                  {it.presentacion_nombre && it.presentacion_nombre !== it.tipo_unidad
                    ? ` (${it.presentacion_nombre})`
                    : ''}
                </td>
                <td style={{ padding: '0.3rem 0.25rem 0.3rem 0', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  S/ {Number(it.precio_unitario).toFixed(2)}
                </td>
                <td style={{ padding: '0.3rem 0', textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  S/ {Number(it.subtotal).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <hr />
        <div>Método de Pago: <strong>{receipt.metodo_pago}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal Base (IGV inc.):</span>
          <span>S/ {Number(receipt.subtotal).toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>IGV Informativo (18%):</span>
          <span>S/ {Number(receipt.igv).toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800, marginTop: '0.2rem' }}>
          <span>TOTAL:</span>
          <span>S/ {Number(receipt.total).toFixed(2)}</span>
        </div>
        {emp.mensaje_pie && (
          <div style={{ textAlign: 'center', fontSize: '0.74rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
            {emp.mensaje_pie}
          </div>
        )}
        <hr />
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
          <Button block onClick={() => window.print()}>Imprimir 80mm / PDF</Button>
          <Button variant="secondary" block onClick={onClose}>Nueva Venta</Button>
        </div>
      </div>
    </Modal>
  );
}
