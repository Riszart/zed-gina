import { Input } from '../common/Input';

export function DigitalVerifyCheck({
  appDigital,
  onChangeApp,
  verificado,
  onChangeVerificado,
  referencia,
  onChangeReferencia,
}) {
  return (
    <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '0.65rem' }}>
      <div className="pills-row">
        {['Yape', 'Plin'].map((app) => (
          <button
            key={app}
            type="button"
            className={`pill-btn ${appDigital === app ? 'active' : ''}`}
            onClick={() => onChangeApp(app)}
          >
            {app}
          </button>
        ))}
      </div>
      <Input
        id="ref-dig"
        label="Código / Referencia Operación (opcional)"
        placeholder="Ej: YAP-9921"
        value={referencia}
        onChange={(e) => onChangeReferencia(e.target.value)}
      />
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--color-accent-text)' }}>
        <input
          type="checkbox"
          checked={verificado}
          onChange={(e) => onChangeVerificado(e.target.checked)}
        />
        Abono {appDigital} verificado en cuenta (obligatorio)
      </label>
    </div>
  );
}
