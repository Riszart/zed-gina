import { Badge } from '../common/Badge';

export function ExpiryLotRow({ lote }) {
  const dias = Math.ceil((new Date(lote.fecha_vencimiento) - new Date()) / (1000 * 60 * 60 * 24));
  return (
    <tr>
      <td>{lote.producto?.nombre}</td>
      <td>{lote.codigo_lote}</td>
      <td>{Number(lote.cantidad_disponible).toFixed(3)}</td>
      <td>{lote.fecha_vencimiento}</td>
      <td>
        <Badge tone={dias <= 7 ? 'danger' : 'warning'}>
          {dias <= 0 ? 'VENCIDO' : `Vence en ${dias} días`}
        </Badge>
      </td>
    </tr>
  );
}
