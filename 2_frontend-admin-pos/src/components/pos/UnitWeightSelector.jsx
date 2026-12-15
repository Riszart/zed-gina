export function UnitWeightSelector({ tipoUnidad, value, onChange }) {
  const isKg = tipoUnidad === 'Kilogramo';
  return (
    <input
      type="number"
      className="field-input"
      style={{ width: '92px', padding: '0.3rem 0.45rem' }}
      step={isKg ? '0.050' : '1'}
      min={isKg ? '0.050' : '1'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
