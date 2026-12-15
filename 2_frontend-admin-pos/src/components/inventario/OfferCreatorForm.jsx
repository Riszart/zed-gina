import { useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { useToast } from '../../context/ToastContext';

export function OfferCreatorForm({ productos, unidades, categorias, onCreated }) {
  const { showToast } = useToast();
  const [alcance, setAlcance] = useState('PRODUCTOS');
  const [selectedIds, setSelectedIds] = useState([]);
  const [prodSearch, setProdSearch] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [unidadId, setUnidadId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    titulo: '',
    motivo: 'TEMPORADA',
    tipo_descuento: 'PORCENTAJE',
    valor_descuento: '15',
    cantidad_minima: '1',
    fecha_inicio: new Date().toISOString().slice(0, 10),
    fecha_fin: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  const filteredProds = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return productos.filter((p) => !q || p.nombre.toLowerCase().includes(q));
  }, [productos, prodSearch]);

  const affectedProducts = useMemo(() => {
    if (alcance === 'TODOS') return productos;
    if (alcance === 'PRODUCTOS') return productos.filter((p) => selectedIds.includes(p.id));
    if (alcance === 'CATEGORIA') return productos.filter((p) => String(p.id_categoria) === String(idCategoria));
    if (alcance === 'UNIDAD') {
      return productos.filter((p) => String(p.categoria?.unidad_negocio_id) === String(unidadId));
    }
    return [];
  }, [alcance, productos, selectedIds, idCategoria, unidadId]);

  const toggleProduct = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllFiltered = () => {
    const ids = filteredProds.map((p) => p.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const clearSelected = () => setSelectedIds([]);

  const calcPreviewPrice = (prod) => {
    const val = Number(form.valor_descuento || 0);
    if (form.tipo_descuento === 'PORCENTAJE') {
      return Math.max(0.1, Number(prod.precio_venta) * (1 - val / 100));
    }
    return val;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (affectedProducts.length === 0) {
      showToast('Selecciona al menos un producto, categoría o unidad para aplicar la oferta.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/ofertas/masivas', {
        method: 'POST',
        body: {
          alcance,
          productos_ids: alcance === 'PRODUCTOS' ? selectedIds : undefined,
          id_categoria: alcance === 'CATEGORIA' ? Number(idCategoria) : null,
          unidad_negocio_id: alcance === 'UNIDAD' ? Number(unidadId) : null,
          titulo: form.titulo,
          motivo: form.motivo,
          tipo_descuento: form.tipo_descuento,
          valor_descuento: Number(form.valor_descuento),
          cantidad_minima: Number(form.cantidad_minima),
          fecha_inicio: form.fecha_inicio,
          fecha_fin: form.fecha_fin,
        },
      });
      showToast(res.mensaje || 'Oferta aplicada correctamente.', 'success');
      setForm((f) => ({ ...f, titulo: '' }));
      setSelectedIds([]);
      onCreated();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: '1rem' }}>
      {/* Paso 1: Elegir a qué se aplica */}
      <div>
        <label className="field-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
          1. ¿A qué productos deseas aplicar esta oferta o campaña (ej. Black Friday)?
        </label>
        <div className="pills-row">
          {[
            { id: 'PRODUCTOS', label: '☑️ Varios Productos (Selección múltiple)' },
            { id: 'CATEGORIA', label: '🗂️ Toda una Categoría' },
            { id: 'UNIDAD', label: '🏪 Toda una Unidad (Minimarket / Licorería / Librería)' },
            { id: 'TODOS', label: '🔥 Toda la Tienda (Campaña General)' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${alcance === opt.id ? 'active' : ''}`}
              onClick={() => setAlcance(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selector dinámico según alcance */}
      {alcance === 'PRODUCTOS' && (
        <div style={{ background: 'var(--color-bg)', padding: '0.85rem', borderRadius: '8px', display: 'grid', gap: '0.6rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="field-input"
              style={{ flex: 1, minWidth: '220px' }}
              placeholder="Filtrar productos para marcar..."
              value={prodSearch}
              onChange={(e) => setProdSearch(e.target.value)}
            />
            <Button type="button" variant="secondary" onClick={selectAllFiltered}>
              Marcar visibles ({filteredProds.length})
            </Button>
            <Button type="button" variant="secondary" onClick={clearSelected}>
              Limpiar ({selectedIds.length})
            </Button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: '0.45rem',
              maxHeight: '210px',
              overflowY: 'auto',
              padding: '0.2rem',
            }}
          >
            {filteredProds.map((p) => {
              const checked = selectedIds.includes(p.id);
              return (
                <label
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.45rem 0.6rem',
                    borderRadius: '6px',
                    background: checked ? 'var(--color-primary-light)' : 'var(--color-surface)',
                    border: `1px solid ${checked ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleProduct(p.id)} />
                  <span style={{ flex: 1 }}>
                    <strong>{p.nombre}</strong>
                    <small style={{ display: 'block', color: 'var(--color-text-muted)' }}>
                      Normal: S/ {Number(p.precio_venta).toFixed(2)}
                    </small>
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {alcance === 'CATEGORIA' && (
        <div className="field-group" style={{ maxWidth: '380px' }}>
          <label className="field-label">Seleccionar Categoría</label>
          <select className="field-input" value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)} required>
            <option value="">-- Elegir categoría --</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.unidad} — {c.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      {alcance === 'UNIDAD' && (
        <div className="field-group" style={{ maxWidth: '380px' }}>
          <label className="field-label">Seleccionar Unidad de Negocio</label>
          <select className="field-input" value={unidadId} onChange={(e) => setUnidadId(e.target.value)} required>
            <option value="">-- Elegir unidad --</option>
            {unidades.map((u) => (
              <option key={u.id} value={u.id}>{u.nombre}</option>
            ))}
          </select>
        </div>
      )}

      {/* Paso 2: Datos de la campaña y tipo de descuento */}
      <div className="form-grid">
        <Input
          label="Título de la Campaña / Oferta *"
          placeholder="Ej: Black Friday Z3dGina, Liquidación Lácteos..."
          value={form.titulo}
          onChange={(e) => setForm({ ...form, titulo: e.target.value })}
          required
        />
        <div className="field-group">
          <label className="field-label">Motivo</label>
          <select className="field-input" value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })}>
            <option value="TEMPORADA">TEMPORADA (Black Friday / Campaña)</option>
            <option value="VENCIMIENTO">VENCIMIENTO (Liquidación FEFO)</option>
            <option value="MAYORISTA">MAYORISTA (Por cantidad)</option>
          </select>
        </div>
        <div className="field-group">
          <label className="field-label">Tipo de Descuento</label>
          <select
            className="field-input"
            value={form.tipo_descuento}
            onChange={(e) => setForm({ ...form, tipo_descuento: e.target.value })}
          >
            <option value="PORCENTAJE">Descuento en Porcentaje (% OFF)</option>
            <option value="PRECIO_FIJO">Precio Fijo Promocional (S/)</option>
          </select>
        </div>
        <Input
          type="number"
          step={form.tipo_descuento === 'PORCENTAJE' ? '1' : '0.01'}
          label={form.tipo_descuento === 'PORCENTAJE' ? 'Porcentaje de Descuento (%)' : 'Precio Oferta Fijo (S/)'}
          value={form.valor_descuento}
          onChange={(e) => setForm({ ...form, valor_descuento: e.target.value })}
          required
        />
        <Input
          type="number"
          step="0.001"
          label="Cantidad Mínima"
          value={form.cantidad_minima}
          onChange={(e) => setForm({ ...form, cantidad_minima: e.target.value })}
          required
        />
        <Input
          type="date"
          label="Fecha Inicio"
          value={form.fecha_inicio}
          onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
          required
        />
        <Input
          type="date"
          label="Fecha Fin"
          value={form.fecha_fin}
          onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
          required
        />
      </div>

      {/* Vista previa de impacto antes de guardar */}
      <div
        style={{
          background: 'var(--color-primary-light)',
          padding: '0.85rem 1rem',
          borderRadius: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ fontSize: '0.86rem' }}>
          <strong>Productos que recibirán la oferta: </strong>
          <Badge tone="success">{affectedProducts.length} productos</Badge>
          {affectedProducts.length > 0 && (
            <div style={{ marginTop: '0.3rem', color: 'var(--color-text-muted)' }}>
              Ejemplo: {affectedProducts.slice(0, 3).map((p) => (
                <span key={p.id} style={{ marginRight: '0.85rem' }}>
                  {p.nombre}: <s>S/ {Number(p.precio_venta).toFixed(2)}</s> →{' '}
                  <strong style={{ color: 'var(--color-accent-text)' }}>
                    S/ {calcPreviewPrice(p).toFixed(2)}
                  </strong>
                </span>
              ))}
              {affectedProducts.length > 3 && <span>...y {affectedProducts.length - 3} más</span>}
            </div>
          )}
        </div>
        <Button type="submit" disabled={submitting || affectedProducts.length === 0}>
          {submitting ? 'Aplicando ofertas...' : `Publicar Oferta (${affectedProducts.length} prod.)`}
        </Button>
      </div>
    </form>
  );
}
