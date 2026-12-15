export function PaymentMethodTabs({ value, onChange }) {
  const methods = ['Efectivo', 'Billetera Digital', 'Mixto', 'Crédito'];
  const labels = {
    Efectivo: 'Efectivo',
    'Billetera Digital': 'Yape / Plin',
    Mixto: 'Mixto',
    'Crédito': 'Fiado',
  };
  return (
    <div className="pills-row" style={{ margin: '0.65rem 0' }}>
      {methods.map((m) => (
        <button
          key={m}
          type="button"
          className={`pill-btn ${value === m ? 'active' : ''}`}
          onClick={() => onChange(m)}
        >
          {labels[m]}
        </button>
      ))}
    </div>
  );
}
