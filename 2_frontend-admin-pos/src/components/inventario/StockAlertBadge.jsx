import { Badge } from '../common/Badge';

export function StockAlertBadge({ stock, stockMinimo }) {
  if (Number(stock) <= 0) return <Badge tone="danger">Agotado</Badge>;
  if (Number(stock) <= Number(stockMinimo)) return <Badge tone="warning">Stock Mínimo</Badge>;
  return <Badge tone="success">OK</Badge>;
}
