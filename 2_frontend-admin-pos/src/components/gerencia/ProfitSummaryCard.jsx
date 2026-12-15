export function ProfitSummaryCard({ title, amount, tone = 'primary' }) {
  const colorMap = {
    primary: 'var(--color-primary-dark)',
    success: 'var(--color-success)',
    warning: 'var(--color-warning)',
  };
  return (
    <div className="card">
      <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>{title}</div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: colorMap[tone], marginTop: '0.25rem' }}>
        S/ {Number(amount || 0).toFixed(2)}
      </div>
    </div>
  );
}
