import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUpload } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

function buildPreviewBg(slide) {
  const c1 = slide.color_fondo || '#1e3f1a';
  const c2 = slide.color_fondo_2 || '#3a7233';
  const tipo = slide.tipo_fondo || 'DEGRADADO_LINEAL';

  if (tipo === 'IMAGEN' && slide.imagen_fondo) {
    return {
      backgroundImage: `linear-gradient(rgba(15, 25, 14, 0.55), rgba(15, 25, 14, 0.55)), url(${slide.imagen_fondo})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  }
  if (tipo === 'SOLIDO') {
    return { background: c1 };
  }
  if (tipo === 'DEGRADADO_RADIAL') {
    return { background: `radial-gradient(circle at top left, ${c1}, ${c2})` };
  }
  return { background: `linear-gradient(120deg, ${c1} 0%, ${c2} 100%)` };
}

export function WebConfigPage() {
  const { showToast } = useToast();

  // 3 modos: 'TODO_ACTIVO' | 'SOLO_RECOJO' | 'TODO_DESHABILITADO'
  const [modoPedidos, setModoPedidos] = useState('TODO_ACTIVO');
  const [mensajeDeshabilitado, setMensajeDeshabilitado] = useState('');
  const [mensajeEnviosDeshabilitado, setMensajeEnviosDeshabilitado] = useState('');
  const [slides, setSlides] = useState([]);
  const [twa, setTwa] = useState({
    url_web_https: 'https://zedgina.pe',
    url_pos_https: 'https://pos.zedgina.pe',
    url_api_https: 'https://api.zedgina.pe',
    package_web: 'com.zedgina.tienda',
    package_pos: 'com.zedgina.smartpos',
    sha256_fingerprint: 'REEMPLAZAR_CON_HUELLA_SHA256_DEL_KEYSTORE_ANDROID',
  });
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [loading, setLoading] = useState(true);

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/configuracion');
      const d = res.data;
      if (!d.pedidos_web_habilitados) {
        setModoPedidos('TODO_DESHABILITADO');
      } else if (d.envios_domicilio_habilitados === false) {
        setModoPedidos('SOLO_RECOJO');
      } else {
        setModoPedidos('TODO_ACTIVO');
      }
      setMensajeDeshabilitado(d.mensaje_pedidos_deshabilitados || '');
      setMensajeEnviosDeshabilitado(d.mensaje_envios_deshabilitados || '');
      if (d.twa) {
        setTwa((prev) => ({ ...prev, ...d.twa }));
      }
      setSlides(
        (d.carrusel_inicio || []).map((s) => ({
          tipo_fondo: 'DEGRADADO_LINEAL',
          color_fondo: '#1e3f1a',
          color_fondo_2: '#3a7233',
          imagen_fondo: null,
          ...s,
        }))
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const guardarPedidosToggle = async (e) => {
    e.preventDefault();
    const pedidos_web_habilitados = modoPedidos !== 'TODO_DESHABILITADO';
    const envios_domicilio_habilitados = modoPedidos === 'TODO_ACTIVO';
    try {
      await apiRequest('/configuracion/pedidos-web', {
        method: 'PUT',
        body: {
          pedidos_web_habilitados,
          envios_domicilio_habilitados,
          mensaje_pedidos_deshabilitados: mensajeDeshabilitado,
          mensaje_envios_deshabilitados: mensajeEnviosDeshabilitado,
        },
      });
      showToast('Configuración de pedidos y envíos online actualizada.', 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updateSlide = (idx, field, value) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const handleUploadImage = async (idx, file) => {
    if (!file) return;
    setUploadingIdx(idx);
    try {
      const fd = new FormData();
      fd.append('imagen', file);
      const res = await apiUpload('/configuracion/carrusel/imagen', fd);
      setSlides((prev) =>
        prev.map((s, i) =>
          i === idx ? { ...s, imagen_fondo: res.url, tipo_fondo: 'IMAGEN' } : s
        )
      );
      showToast('Imagen subida y asignada al banner. Recuerda publicar los cambios.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingIdx(null);
    }
  };

  const agregarSlide = () => {
    setSlides((prev) => [
      ...prev,
      {
        id: Date.now(),
        etiqueta: 'PROMOCIÓN Z3DGINA',
        titulo: 'Nuevo Banner de Portada',
        subtitulo: 'Describe aquí la promoción o novedad para tus clientes.',
        texto_boton: 'Explorar Catálogo',
        enlace_unidad: 'Todos',
        tipo_fondo: 'DEGRADADO_LINEAL',
        color_fondo: '#1e3f1a',
        color_fondo_2: '#3a7233',
        imagen_fondo: null,
        activo: true,
      },
    ]);
  };

  const eliminarSlide = (idx) => {
    if (slides.length <= 1) {
      showToast('Debe existir al menos un banner en el carrusel de Inicio.', 'error');
      return;
    }
    setSlides((prev) => prev.filter((_, i) => i !== idx));
  };

  const guardarCarrusel = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/configuracion/carrusel', {
        method: 'PUT',
        body: { slides },
      });
      showToast('Carrusel de Inicio publicado (cambio automático cada 5 segundos).', 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const guardarTwaHttps = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/configuracion/twa', {
        method: 'PUT',
        body: twa,
      });
      showToast('URLs HTTPS de producción y Digital Asset Links TWA guardados.', 'success');
      cargar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const descargarAssetLinks = () => {
    const payload = [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: twa.package_web || 'com.zedgina.tienda',
          sha256_cert_fingerprints: [twa.sha256_fingerprint],
        },
      },
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: twa.package_pos || 'com.zedgina.smartpos',
          sha256_cert_fingerprints: [twa.sha256_fingerprint],
        },
      },
    ];
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'assetlinks.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="card">Cargando configuración de la tienda web...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: '1.15rem' }}>
      {/* 1. Control de Envíos y Pedidos Online (3 Estados) */}
      <div
        className="card"
        style={{
          borderTop: `4px solid ${
            modoPedidos === 'TODO_ACTIVO'
              ? 'var(--color-success)'
              : modoPedidos === 'SOLO_RECOJO'
              ? 'var(--color-gold)'
              : 'var(--color-danger)'
          }`,
        }}
      >
        <div className="section-header">
          <div>
            <h3>Control de Pedidos y Envíos Online (Tienda Web)</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Elige si la tienda web acepta pedidos con envío a domicilio, solo recojo en tienda o si los pedidos están pausados.
            </p>
          </div>
          <Badge
            tone={
              modoPedidos === 'TODO_ACTIVO'
                ? 'success'
                : modoPedidos === 'SOLO_RECOJO'
                ? 'warning'
                : 'danger'
            }
          >
            {modoPedidos === 'TODO_ACTIVO'
              ? 'PEDIDOS Y ENVÍOS ACTIVOS'
              : modoPedidos === 'SOLO_RECOJO'
              ? 'SOLO RECOJO EN TIENDA (SIN ENVÍO)'
              : 'PEDIDOS NO DISPONIBLES'}
          </Badge>
        </div>

        <form onSubmit={guardarPedidosToggle} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="pills-row">
            <button
              type="button"
              className={`pill-btn ${modoPedidos === 'TODO_ACTIVO' ? 'active' : ''}`}
              onClick={() => setModoPedidos('TODO_ACTIVO')}
            >
              ✅ Habilitar Pedidos y Envíos a Domicilio
            </button>
            <button
              type="button"
              className={`pill-btn ${modoPedidos === 'SOLO_RECOJO' ? 'active' : ''}`}
              style={
                modoPedidos === 'SOLO_RECOJO'
                  ? { background: 'var(--color-gold)', borderColor: 'var(--color-gold)', color: '#1b2319' }
                  : {}
              }
              onClick={() => setModoPedidos('SOLO_RECOJO')}
            >
              🏪 Permitir Pedidos (Envío a Domicilio No Disponible)
            </button>
            <button
              type="button"
              className={`pill-btn ${modoPedidos === 'TODO_DESHABILITADO' ? 'active' : ''}`}
              style={
                modoPedidos === 'TODO_DESHABILITADO'
                  ? { background: 'var(--color-danger)', borderColor: 'var(--color-danger)' }
                  : {}
              }
              onClick={() => setModoPedidos('TODO_DESHABILITADO')}
            >
              ⛔ Deshabilitar Todo (No disponible en estos momentos)
            </button>
          </div>

          <Input
            label="Mensaje cuando el Envío a Domicilio esté deshabilitado (Solo Recojo)"
            value={mensajeEnviosDeshabilitado}
            onChange={(e) => setMensajeEnviosDeshabilitado(e.target.value)}
            required
          />

          <Input
            label="Mensaje cuando todos los Pedidos Online estén deshabilitados"
            value={mensajeDeshabilitado}
            onChange={(e) => setMensajeDeshabilitado(e.target.value)}
            required
          />

          <div>
            <Button type="submit">Guardar Estado de Pedidos y Envíos</Button>
          </div>
        </form>
      </div>

      {/* 2. Carrusel Principal de la Sección Inicio (Imagen de fondo + 2 tonos + Degradado / Sólido) */}
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Portada de la Tienda Web — Carrusel Principal (Cambio automático cada 5 seg.)</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Personaliza cada banner con un color sólido, degradado de dos tonos o una imagen subida como fondo.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={agregarSlide}>
            + Agregar Banner al Carrusel
          </Button>
        </div>

        <form onSubmit={guardarCarrusel} style={{ display: 'grid', gap: '1rem' }}>
          {slides.map((s, idx) => (
            <div
              key={s.id}
              className="card"
              style={{ background: 'var(--color-bg)', padding: '1rem', display: 'grid', gap: '0.8rem' }}
            >
              <div className="section-header" style={{ marginBottom: 0 }}>
                <strong>Banner #{idx + 1}</strong>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(s.activo)}
                      onChange={(e) => updateSlide(idx, 'activo', e.target.checked)}
                    />
                    Visible en web
                  </label>
                  <Button type="button" variant="danger" onClick={() => eliminarSlide(idx)}>
                    Quitar
                  </Button>
                </div>
              </div>

              {/* Vista previa en vivo del banner */}
              <div
                style={{
                  ...buildPreviewBg(s),
                  color: '#fff',
                  borderRadius: '8px',
                  padding: '1rem 1.2rem',
                  minHeight: '95px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: '0.25rem',
                }}
              >
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#e09f1f' }}>{s.etiqueta}</span>
                <strong style={{ fontSize: '1.05rem' }}>{s.titulo}</strong>
                <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>{s.subtitulo}</span>
              </div>

              <div className="form-grid">
                <Input
                  label="Etiqueta superior *"
                  value={s.etiqueta}
                  onChange={(e) => updateSlide(idx, 'etiqueta', e.target.value)}
                  required
                />
                <Input
                  label="Título principal *"
                  value={s.titulo}
                  onChange={(e) => updateSlide(idx, 'titulo', e.target.value)}
                  required
                />
                <Input
                  label="Subtítulo / Descripción"
                  value={s.subtitulo || ''}
                  onChange={(e) => updateSlide(idx, 'subtitulo', e.target.value)}
                />
                <Input
                  label="Texto del botón *"
                  value={s.texto_boton}
                  onChange={(e) => updateSlide(idx, 'texto_boton', e.target.value)}
                  required
                />
                <div className="field-group">
                  <label className="field-label">Sección a la que dirige el botón</label>
                  <select
                    className="field-input"
                    value={s.enlace_unidad}
                    onChange={(e) => updateSlide(idx, 'enlace_unidad', e.target.value)}
                  >
                    <option value="Todos">Catálogo Completo</option>
                    <option value="Ofertas">Ofertas del Día</option>
                    <option value="Minimarket">Minimarket</option>
                    <option value="Licoreria">Licorería</option>
                    <option value="Libreria">Librería</option>
                    <option value="Heladeria">Heladería</option>
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label">Tipo de Fondo</label>
                  <select
                    className="field-input"
                    value={s.tipo_fondo || 'DEGRADADO_LINEAL'}
                    onChange={(e) => updateSlide(idx, 'tipo_fondo', e.target.value)}
                  >
                    <option value="DEGRADADO_LINEAL">Degradado Lineal (2 Tonos)</option>
                    <option value="DEGRADADO_RADIAL">Degradado Radial (2 Tonos)</option>
                    <option value="SOLIDO">Un Solo Color (Sólido)</option>
                    <option value="IMAGEN">Imagen de Fondo Subida</option>
                  </select>
                </div>

                {s.tipo_fondo !== 'IMAGEN' && (
                  <div className="field-group">
                    <label className="field-label">Color Principal (Tono 1)</label>
                    <input
                      type="color"
                      className="field-input"
                      style={{ height: '40px', padding: '0.2rem' }}
                      value={s.color_fondo || '#1e3f1a'}
                      onChange={(e) => updateSlide(idx, 'color_fondo', e.target.value)}
                    />
                  </div>
                )}

                {(s.tipo_fondo === 'DEGRADADO_LINEAL' || s.tipo_fondo === 'DEGRADADO_RADIAL') && (
                  <div className="field-group">
                    <label className="field-label">Color Secundario (Tono 2)</label>
                    <input
                      type="color"
                      className="field-input"
                      style={{ height: '40px', padding: '0.2rem' }}
                      value={s.color_fondo_2 || '#3a7233'}
                      onChange={(e) => updateSlide(idx, 'color_fondo_2', e.target.value)}
                    />
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Subir Imagen de Fondo (JPG / PNG / WEBP)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="field-input"
                    disabled={uploadingIdx === idx}
                    onChange={(e) => handleUploadImage(idx, e.target.files?.[0])}
                  />
                  {s.imagen_fondo && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                      <small style={{ color: 'var(--color-success)', fontWeight: 700 }}>✓ Imagen cargada</small>
                      <button
                        type="button"
                        onClick={() => {
                          updateSlide(idx, 'imagen_fondo', null);
                          updateSlide(idx, 'tipo_fondo', 'DEGRADADO_LINEAL');
                        }}
                        style={{ border: 'none', background: 'none', color: 'var(--color-danger)', fontSize: '0.76rem' }}
                      >
                        Quitar imagen
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          <div>
            <Button type="submit">Publicar Cambios del Carrusel de Inicio</Button>
          </div>
        </form>
      </div>

      {/* 3. Configuración TWA (Android App) y URLs HTTPS Obligatorias para Producción */}
      <div className="card" style={{ borderTop: '4px solid var(--color-primary)' }}>
        <div className="section-header">
          <div>
            <h3>App Android (TWA / PWA) y URLs HTTPS de Producción</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              Para empaquetar la Tienda Web y el Sistema POS como apps Android (Trusted Web Activity) es obligatorio usar HTTPS. Configura aquí tus dominios https:// y la huella SHA-256 de tu firma Android.
            </p>
          </div>
          <Badge tone={window.location.protocol === 'https:' ? 'success' : 'warning'}>
            {window.location.protocol === 'https:' ? 'HTTPS ACTIVO' : 'MODO LOCAL (HTTP)'}
          </Badge>
        </div>

        <form onSubmit={guardarTwaHttps} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="form-grid">
            <Input
              label="URL Producción Tienda Web (https://) *"
              placeholder="https://zedgina.pe"
              value={twa.url_web_https || ''}
              onChange={(e) => setTwa({ ...twa, url_web_https: e.target.value })}
              required
            />
            <Input
              label="URL Producción Sistema POS/Admin (https://) *"
              placeholder="https://pos.zedgina.pe"
              value={twa.url_pos_https || ''}
              onChange={(e) => setTwa({ ...twa, url_pos_https: e.target.value })}
              required
            />
            <Input
              label="URL Producción API Laravel (https://) *"
              placeholder="https://api.zedgina.pe"
              value={twa.url_api_https || ''}
              onChange={(e) => setTwa({ ...twa, url_api_https: e.target.value })}
              required
            />
            <Input
              label="Package Name Android (Tienda Web) *"
              placeholder="com.zedgina.tienda"
              value={twa.package_web || ''}
              onChange={(e) => setTwa({ ...twa, package_web: e.target.value })}
              required
            />
            <Input
              label="Package Name Android (Sistema POS) *"
              placeholder="com.zedgina.smartpos"
              value={twa.package_pos || ''}
              onChange={(e) => setTwa({ ...twa, package_pos: e.target.value })}
              required
            />
            <Input
              label="Huella SHA-256 Certificado Android (Keystore) *"
              placeholder="AA:BB:CC:DD:..."
              value={twa.sha256_fingerprint || ''}
              onChange={(e) => setTwa({ ...twa, sha256_fingerprint: e.target.value })}
              required
            />
          </div>

          <div
            style={{
              background: 'var(--color-bg)',
              padding: '0.75rem 0.9rem',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: 'var(--color-text-muted)',
            }}
          >
            <strong>Nota para despliegue en servidor:</strong> Al pasar a producción en Ubuntu, ejecuta{' '}
            <code>./configurar-https.sh</code> en la raíz del proyecto para aplicar estas URLs <code>https://</code> en los archivos <code>.env</code>, compilar ambos frontends (<code>npm run build</code>) y actualizar <code>/.well-known/assetlinks.json</code>.
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Button type="submit">Guardar Configuración TWA y HTTPS</Button>
            <Button type="button" variant="secondary" onClick={descargarAssetLinks}>
              ⬇️ Descargar assetlinks.json
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}