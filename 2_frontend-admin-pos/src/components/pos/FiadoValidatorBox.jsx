import { Badge } from '../common/Badge';

export function FiadoValidatorBox({ clientes, selectedId, onChangeId, totalVenta }) {
  const cliente = clientes.find((c) => String(c.id) === String(selectedId));
  const cupo = cliente ? Number(cliente.limite_credito) - Number(cliente.saldo_deuda) : 0;
  const pasaFiltro = cliente && cliente.apto_credito && cliente.activo && cupo >= totalVenta;

  return (
    <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '0.65rem' }}>
      <label className="field-label">Seleccionar Cliente Fiado</label>
      <select
        className="field-input"
        value={selectedId}
        onChange={(e) => onChangeId(e.target.value)}
      >
        <option value="">-- Elegir cliente --</option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre_completo} (Deuda: S/ {Number(c.saldo_deuda).toFixed(2)} / Tope: S/ {Number(c.limite_credito).toFixed(2)})
          </option>
        ))}
      </select>
      {cliente && (
        <div style={{ fontSize: '0.84rem', padding: '0.55rem', background: 'var(--color-bg)', borderRadius: '6px' }}>
          <div>Cupo disponible: <strong>S/ {cupo.toFixed(2)}</strong></div>
          <div style={{ marginTop: '0.3rem' }}>
            {pasaFiltro ? (
              <Badge tone="success">APROBADO (Triple Filtro RN-01)</Badge>
            ) : (
              <Badge tone="danger">BLOQUEADO (Impedido o excede cupo)</Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
