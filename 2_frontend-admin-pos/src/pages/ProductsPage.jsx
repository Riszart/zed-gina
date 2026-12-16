import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, apiUpload } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

const EMPTY_PROD = {
  codigo_barras: '',
  nombre: '',
  id_categoria: '',
  tipo_unidad: 'Unidad',
  precio_costo: '',
  precio_venta: '',
  stock: '0',
  stock_minimo: '3',
  fecha_vencimiento: '',
  imagen_url: '',
  visible_web: true,
};

export function ProductsPage() {
  const { showToast } = useToast();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [prodForm, setProdForm] = useState(EMPTY_PROD);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [pRes, uRes] = await Promise.all([
        apiRequest('/productos?incluir_inactivos=1'),
        apiRequest('/unidades-categorias'),
      ]);
      setProductos(pRes.data || []);
      const cats = (uRes.data || []).flatMap((u) =>
        (u.categorias || []).map((c) => ({ ...c, unidad: u.nombre }))
      );
      setCategorias(cats);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter(
      (p) => !q || p.nombre.toLowerCase().includes(q) || (p.codigo_barras || '').includes(q)
    );
  }, [productos, busqueda]);

  const abrirNuevo = () => {
    setEditingId(null);
    setProdForm(EMPTY_PROD);
    setModalOpen(true);
  };

  const abrirEditar = (p) => {
    setEditingId(p.id);
    setProdForm({
      codigo_barras: p.codigo_barras || '',
      nombre: p.nombre || '',
      id_categoria: String(p.id_categoria || ''),
      tipo_unidad: p.tipo_unidad || 'Unidad',
      precio_costo: String(p.precio_costo ?? ''),
      precio_venta: String(p.precio_venta ?? ''),
      stock: String(p.stock ?? '0'),
      stock_minimo: String(p.stock_minimo ?? '3'),
      fecha_vencimiento: p.fecha_vencimiento || '',
      imagen_url: p.imagen_url || '',
      visible_web: Boolean(p.visible_web),
    });
    setModalOpen(true);
  };

  const handleUploadImage = async (file) => {
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('imagen', file);
      const res = await apiUpload('/productos/imagen', fd);
      setProdForm((prev) => ({ ...prev, imagen_url: res.url }));
      showToast('Imagen del producto subida correctamente.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const guardarProducto = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...prodForm,
        codigo_barras: prodForm.codigo_barras || null,
        fecha_vencimiento: prodForm.fecha_vencimiento || null,
        imagen_url: prodForm.imagen_url || null,
      };
      if (editingId) {
        await apiRequest(`/productos/${editingId}`, { method: 'PUT', body: payload });
        showToast('Producto modificado y auditado correctamente.', 'success');
      } else {
        await apiRequest('/productos', { method: 'POST', body: payload });
        showToast('Producto registrado en el catálogo.', 'success');
      }
      setModalOpen(false);
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleWeb = async (prod) => {
    try {
      await apiRequest(`/productos/${prod.id}`, {
        method: 'PUT',
        body: { visible_web: !prod.visible_web },
      });
      showToast('Visibilidad en tienda web actualizada.', 'info');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleProducto = async (id) => {
    try {
      await apiRequest(`/productos/${id}/activo`, { method: 'PATCH' });
      showToast('Estado lógico del producto actualizado.', 'info');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const agregarPresentacion = async (prod) => {
    const nombre = window.prompt(`Nombre de presentación para ${prod.nombre} (Ej: Six-Pack, Caja):`);
    if (!nombre) return;
    const factor = window.prompt('¿Cuántas unidades descuenta? (Ej: 6, 12, 24):', '6');
    const precio = window.prompt('Precio de venta de esta presentación (S/):');
    if (!factor || !precio) return;
    try {
      await apiRequest(`/productos/${prod.id}/presentaciones`, {
        method: 'POST',
        body: { nombre_presentacion: nombre, factor_unidades: Number(factor), precio_venta: Number(precio) },
      });
      showToast('Presentación agregada correctamente.', 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Catálogo Maestro de Productos ({filtrados.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Gestiona imágenes, precios, categorías, presentaciones y visibilidad en la tienda online.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="field-input"
              style={{ width: '260px' }}
              placeholder="🔍 Buscar producto o código..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <Button onClick={abrirNuevo}>+ Nuevo Producto</Button>
          </div>
        </div>

        <div style={{ overflowX: "auto", width: "100%" }}><table className="data-table">
          <thead>
            <tr>
              <th>Imagen</th>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Unidad</th>
              <th>Costo</th>
              <th>Precio Venta</th>
              <th>Presentaciones</th>
              <th>Web</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((p) => (
              <tr key={p.id}>
                <td style={{ width: '54px' }}>
                  {p.imagen_url ? (
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-border)',
                        background: 'var(--color-bg)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '3px',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={p.imagen_url}
                        alt={p.nombre}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '6px',
                        background: 'var(--color-bg)',
                        border: '1px solid var(--color-border)',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: '1.15rem',
                      }}
                    >
                      📦
                    </div>
                  )}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <strong>{p.nombre}</strong>
                  {p.codigo_barras && (
                    <span style={{ marginLeft: '0.45rem', fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                      [{p.codigo_barras}]
                    </span>
                  )}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{p.categoria?.nombre || '—'}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{p.tipo_unidad}</td>
                <td style={{ whiteSpace: 'nowrap' }}>S/ {Number(p.precio_costo).toFixed(2)}</td>
                <td style={{ whiteSpace: 'nowrap' }}><strong>S/ {Number(p.precio_venta).toFixed(2)}</strong></td>
                <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                  {(p.presentaciones || []).length > 0
                    ? p.presentaciones.map((pr) => `${pr.nombre_presentacion} (S/ ${Number(pr.precio_venta).toFixed(2)})`).join(', ')
                    : '—'}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <Button variant="secondary" className="btn-compact" onClick={() => toggleWeb(p)}>
                    {p.visible_web ? '🌐 Sí' : 'Oculto'}
                  </Button>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <Badge tone={p.activo ? 'success' : 'danger'}>{p.activo ? 'Activo' : 'Baja'}</Badge>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <div className="table-actions-row">
                    <Button variant="secondary" className="btn-compact" onClick={() => abrirEditar(p)}>✏️ Editar</Button>
                    <Button variant="secondary" className="btn-compact" onClick={() => agregarPresentacion(p)}>+ Pack</Button>
                    <Button variant={p.activo ? 'danger' : 'primary'} className="btn-compact" onClick={() => toggleProducto(p.id)}>
                      {p.activo ? 'Baja' : 'Activar'}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>

      {/* Ventana Emergente para Crear o Modificar Producto */}
      <Modal
        open={modalOpen}
        size="lg"
        title={editingId ? 'Modificar Producto Existente' : 'Registrar Nuevo Producto'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={guardarProducto} style={{ display: 'grid', gap: '0.9rem' }}>
          {/* Bloque de Imagen del Producto */}
          <div
            style={{
              display: 'flex',
              gap: '1rem',
              alignItems: 'center',
              background: 'var(--color-bg)',
              padding: '0.85rem',
              borderRadius: '8px',
              flexWrap: 'wrap',
            }}
          >
            {prodForm.imagen_url ? (
              <img
                src={prodForm.imagen_url}
                alt="Vista previa"
                style={{ width: '82px', height: '82px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--color-border)' }}
              />
            ) : (
              <div
                style={{
                  width: '82px',
                  height: '82px',
                  borderRadius: '8px',
                  background: 'var(--color-surface)',
                  border: '1px dashed var(--color-border)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '2rem',
                }}
              >
                🖼️
              </div>
            )}
            <div style={{ flex: 1, minWidth: '220px', display: 'grid', gap: '0.35rem' }}>
              <label className="field-label">Imagen del Producto (JPG / PNG / WEBP)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="field-input"
                disabled={uploadingImg}
                onChange={(e) => handleUploadImage(e.target.files?.[0])}
              />
              {uploadingImg && <small style={{ color: 'var(--color-primary)' }}>Subiendo imagen...</small>}
              {prodForm.imagen_url && (
                <button
                  type="button"
                  onClick={() => setProdForm((p) => ({ ...p, imagen_url: '' }))}
                  style={{ border: 'none', background: 'none', color: 'var(--color-danger)', fontSize: '0.78rem', textAlign: 'left' }}
                >
                  Quitar imagen
                </button>
              )}
            </div>
          </div>

          <div className="form-grid">
            <Input
              label="Código de Barras"
              value={prodForm.codigo_barras}
              onChange={(e) => setProdForm({ ...prodForm, codigo_barras: e.target.value })}
            />
            <Input
              label="Nombre del Producto *"
              value={prodForm.nombre}
              onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })}
              required
            />
            <div className="field-group">
              <label className="field-label">Categoría *</label>
              <select
                className="field-input"
                value={prodForm.id_categoria}
                onChange={(e) => setProdForm({ ...prodForm, id_categoria: e.target.value })}
                required
              >
                <option value="">-- Seleccionar --</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>{c.unidad} — {c.nombre}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Tipo Unidad</label>
              <select
                className="field-input"
                value={prodForm.tipo_unidad}
                onChange={(e) => setProdForm({ ...prodForm, tipo_unidad: e.target.value })}
              >
                <option value="Unidad">Unidad</option>
                <option value="Kilogramo">Kilogramo (3 dec.)</option>
              </select>
            </div>
            <Input
              type="number"
              step="0.01"
              label="Precio Costo (S/) *"
              value={prodForm.precio_costo}
              onChange={(e) => setProdForm({ ...prodForm, precio_costo: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.01"
              label="Precio Venta inc. IGV (S/) *"
              value={prodForm.precio_venta}
              onChange={(e) => setProdForm({ ...prodForm, precio_venta: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.001"
              label={editingId ? 'Stock Actual' : 'Stock Inicial'}
              value={prodForm.stock}
              onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.001"
              label="Stock Mínimo"
              value={prodForm.stock_minimo}
              onChange={(e) => setProdForm({ ...prodForm, stock_minimo: e.target.value })}
              required
            />
            <Input
              type="date"
              label="Fecha de Vencimiento (opcional)"
              value={prodForm.fecha_vencimiento}
              onChange={(e) => setProdForm({ ...prodForm, fecha_vencimiento: e.target.value })}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(prodForm.visible_web)}
              onChange={(e) => setProdForm({ ...prodForm, visible_web: e.target.checked })}
            />
            Mostrar producto en la Tienda Online (Web)
          </label>

          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.35rem' }}>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || uploadingImg}>
              {saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Registrar Producto'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
