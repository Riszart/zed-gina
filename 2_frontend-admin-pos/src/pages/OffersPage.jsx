import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { OfferCreatorForm } from '../components/inventario/OfferCreatorForm';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

export function OffersPage() {
  const { showToast } = useToast();
  const [productos, setProductos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [ofertas, setOfertas] = useState([]);
  const [filtroMotivo, setFiltroMotivo] = useState('TODOS');

  const cargar = useCallback(async () => {
    try {
      const [pRes, uRes, oRes] = await Promise.all([
        apiRequest('/productos'),
        apiRequest('/unidades-categorias'),
        apiRequest('/ofertas'),
      ]);
      setProductos(pRes.data || []);
      const unids = uRes.data || [];
      setUnidades(unids);
      setCategorias(
        unids.flatMap((u) => (u.categorias || []).map((c) => ({ ...c, unidad: u.nombre })))
      );
      setOfertas(oRes.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const toggleOferta = async (id) => {
    try {
      await apiRequest(`/ofertas/${id}/activo`, { method: 'PATCH' });
      showToast('Estado de oferta actualizado.', 'info');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const ofertasFiltradas = ofertas.filter(
    (o) => filtroMotivo === 'TODOS' || o.motivo === filtroMotivo
  );

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>
          Crear Campaña u Oferta Masiva (Individual, Varios Productos, Categoría o Toda la Tienda)
        </h3>
        <OfferCreatorForm
          productos={productos}
          unidades={unidades}
          categorias={categorias}
          onCreated={cargar}
        />
      </div>

      <div className="card">
        <div className="section-header">
          <h3>Listado de Ofertas Activas e Históricas ({ofertasFiltradas.length})</h3>
          <div className="pills-row">
            {['TODOS', 'TEMPORADA', 'VENCIMIENTO', 'MAYORISTA'].map((m) => (
              <button
                key={m}
                type="button"
                className={`pill-btn ${filtroMotivo === m ? 'active' : ''}`}
                onClick={() => setFiltroMotivo(m)}
              >
                {m === 'TODOS' ? 'Todas' : m}
              </button>
            ))}
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Campaña / Título</th>
              <th>Producto</th>
              <th>Motivo</th>
              <th>Normal</th>
              <th>Precio Oferta</th>
              <th>Vigencia</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {ofertasFiltradas.map((o) => (
              <tr key={o.id}>
                <td><strong>{o.titulo}</strong></td>
                <td>{o.producto?.nombre}</td>
                <td><Badge tone="info">{o.motivo}</Badge></td>
                <td style={{ color: 'var(--color-text-muted)', textDecoration: 'line-through' }}>
                  S/ {Number(o.producto?.precio_venta || 0).toFixed(2)}
                </td>
                <td style={{ color: 'var(--color-success)', fontWeight: 800 }}>
                  S/ {Number(o.precio_oferta).toFixed(2)}
                </td>
                <td>{o.fecha_inicio} al {o.fecha_fin}</td>
                <td><Badge tone={o.activo ? 'success' : 'danger'}>{o.activo ? 'Activa' : 'Inactiva'}</Badge></td>
                <td>
                  <Button variant="secondary" onClick={() => toggleOferta(o.id)}>
                    {o.activo ? 'Desactivar' : 'Activar'}
                  </Button>
                </td>
              </tr>
            ))}
            {ofertasFiltradas.length === 0 && (
              <tr><td colSpan={8}>No hay ofertas registradas en este filtro.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
