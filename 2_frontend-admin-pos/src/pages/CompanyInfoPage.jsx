import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { usePos } from '../context/PosContext';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

const PLATAFORMAS = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'web', label: 'Sitio Web / Otro' },
];

const LEMAS_SUGERIDOS = [
  'ZED-GINA — Calidad, confianza y buenos precios todos los días para tu hogar.',
  'Tu bodega vecina de confianza: frescura, rapidez y atención con una sonrisa.',
  'Todo lo que tu familia necesita, cerca de ti y al mejor precio.',
];

export function CompanyInfoPage() {
  const { showToast } = useToast();
  const { cargarDatosPos } = usePos();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [empresa, setEmpresa] = useState({
    tiene_ruc: true,
    nombre_comercial: '',
    razon_social: '',
    ruc: '',
    direccion: '',
    telefono: '',
    whatsapp: '',
    correo: '',
    horario: '',
    mensaje_pie: '',
    redes_sociales: [],
  });

  const cargar = useCallback(async () => {
    try {
      const res = await apiRequest('/configuracion');
      const emp = res.data?.empresa || {};
      const lemaInicial =
        emp.mensaje_pie && !emp.mensaje_pie.includes('18%')
          ? emp.mensaje_pie
          : 'ZED-GINA — Calidad, confianza y buenos precios todos los días para tu hogar.';
      setEmpresa({
        tiene_ruc: emp.tiene_ruc !== undefined ? Boolean(emp.tiene_ruc) : Boolean(emp.ruc),
        nombre_comercial: emp.nombre_comercial || '',
        razon_social: emp.razon_social || '',
        ruc: emp.ruc || '',
        direccion: emp.direccion || '',
        telefono: emp.telefono || '',
        whatsapp: emp.whatsapp || '',
        correo: emp.correo || '',
        horario: emp.horario || '',
        mensaje_pie: lemaInicial,
        redes_sociales: Array.isArray(emp.redes_sociales) ? emp.redes_sociales : [],
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const handleToggleRuc = (checked) => {
    setEmpresa((prev) => ({
      ...prev,
      tiene_ruc: checked,
      ruc: checked ? prev.ruc : '',
    }));
  };

  const agregarRedSocial = () => {
    setEmpresa((prev) => ({
      ...prev,
      redes_sociales: [
        ...(prev.redes_sociales || []),
        {
          id: Date.now(),
          plataforma: 'facebook',
          nombre: 'Facebook',
          url: 'https://',
          activo: true,
        },
      ],
    }));
  };

  const actualizarRedSocial = (idx, field, value) => {
    setEmpresa((prev) => ({
      ...prev,
      redes_sociales: prev.redes_sociales.map((r, i) => {
        if (i !== idx) return r;
        if (field === 'plataforma') {
          const found = PLATAFORMAS.find((p) => p.id === value);
          return {
            ...r,
            plataforma: value,
            nombre: found ? found.label : r.nombre,
          };
        }
        return { ...r, [field]: value };
      }),
    }));
  };

  const quitarRedSocial = (idx) => {
    setEmpresa((prev) => ({
      ...prev,
      redes_sociales: prev.redes_sociales.filter((_, i) => i !== idx),
    }));
  };

  const guardarEmpresa = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...empresa,
        tiene_ruc: Boolean(empresa.tiene_ruc),
        ruc: empresa.tiene_ruc ? (empresa.ruc || '').trim() : '',
      };
      await apiRequest('/configuracion/empresa', {
        method: 'PUT',
        body: payload,
      });
      showToast('Información de la empresa y redes sociales sincronizadas en Web y Caja.', 'success');
      await cargar();
      await cargarDatosPos();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card">Cargando información de la empresa...</div>;
  }

  return (
    <form onSubmit={guardarEmpresa} style={{ display: 'grid', gap: '1.15rem', width: '100%' }}>
      {/* Cabecera de acción superior */}
      <div className="card" style={{ borderTop: '4px solid var(--color-gold)' }}>
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h3>Información Oficial de la Empresa</h3>
              <Badge tone="warning">EXCLUSIVO DUEÑO</Badge>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
              Administra los datos comerciales, lema del pie de página y redes sociales. Todo se sincroniza en tiempo real con la Tienda Web y las boletas internas.
            </p>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Guardando...' : '💾 Guardar Todos los Cambios'}
          </Button>
        </div>
      </div>

      {/* Distribución equilibrada en 2 columnas aprovechando toda la ventana */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(430px, 1fr))',
          gap: '1.15rem',
          alignItems: 'start',
        }}
      >
        {/* COLUMNA IZQUIERDA: Identidad Comercial, RUC, Ubicación y Lema */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          <h4 style={{ color: 'var(--color-accent-text)', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
            🏬 Identidad Comercial, RUC y Lema
          </h4>

          <Input
            id="emp-nombre"
            label="Nombre Comercial *"
            value={empresa.nombre_comercial}
            onChange={(e) => setEmpresa({ ...empresa, nombre_comercial: e.target.value })}
            required
          />

          <div
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '8px',
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(empresa.tiene_ruc)}
                onChange={(e) => handleToggleRuc(e.target.checked)}
              />
              <span>La empresa cuenta con RUC</span>
            </label>
            <Badge tone={empresa.tiene_ruc ? 'success' : 'info'}>
              {empresa.tiene_ruc ? 'Con RUC activo' : 'Sin RUC (oculto en web)'}
            </Badge>
          </div>

          {empresa.tiene_ruc ? (
            <>
              <Input
                id="emp-ruc"
                label="Número de RUC *"
                placeholder="Ej: 20601234567"
                maxLength={11}
                value={empresa.ruc}
                onChange={(e) => setEmpresa({ ...empresa, ruc: e.target.value })}
                required={empresa.tiene_ruc}
              />
              <Input
                id="emp-razon"
                label="Razón Social *"
                value={empresa.razon_social}
                onChange={(e) => setEmpresa({ ...empresa, razon_social: e.target.value })}
                required={empresa.tiene_ruc}
              />
            </>
          ) : (
            <Input
              id="emp-razon-opt"
              label="Nombre del Negocio / Titular (opcional)"
              placeholder="Ej: ZED-GINA — Tu Bodega de Confianza"
              value={empresa.razon_social}
              onChange={(e) => setEmpresa({ ...empresa, razon_social: e.target.value })}
            />
          )}

          <Input
            id="emp-direccion"
            label="Dirección del Local *"
            value={empresa.direccion}
            onChange={(e) => setEmpresa({ ...empresa, direccion: e.target.value })}
            required
          />

          <div style={{ display: 'grid', gap: '0.45rem' }}>
            <Input
              id="emp-pie"
              label="Lema / Mensaje Bonito de Pie de Página (Footer Web y Boletas)"
              placeholder="Ej: ZED-GINA — Calidad, confianza y buenos precios todos los días para tu hogar."
              value={empresa.mensaje_pie}
              onChange={(e) => setEmpresa({ ...empresa, mensaje_pie: e.target.value })}
            />
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {LEMAS_SUGERIDOS.map((lema, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setEmpresa({ ...empresa, mensaje_pie: lema })}
                  style={{
                    fontSize: '0.73rem',
                    padding: '0.25rem 0.55rem',
                    borderRadius: '999px',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg)',
                    color: 'var(--color-text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  ✨ Usar lema #{idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: Horario, Contacto y Redes Sociales Dinámicas */}
        <div style={{ display: 'grid', gap: '1.15rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <h4 style={{ color: 'var(--color-accent-text)', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              🕒 Horario y Canales de Atención
            </h4>

            <Input
              id="emp-horario"
              label="Horario de Atención (visible en la página web) *"
              value={empresa.horario}
              onChange={(e) => setEmpresa({ ...empresa, horario: e.target.value })}
              required
            />
            <Input
              id="emp-correo"
              type="email"
              label="Correo Electrónico de Atención (visible en la página web)"
              value={empresa.correo}
              onChange={(e) => setEmpresa({ ...empresa, correo: e.target.value })}
            />
            <Input
              id="emp-tel"
              label="Teléfono Interno (solo uso interno y boletas; NO se publica en la web)"
              value={empresa.telefono}
              onChange={(e) => setEmpresa({ ...empresa, telefono: e.target.value })}
            />
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div>
                <h4 style={{ color: 'var(--color-accent-text)' }}>🌐 Redes Sociales Oficiales (Footer Web)</h4>
                <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                  Agrega, edita o quita los enlaces de tus redes sociales que aparecerán en el pie de página.
                </p>
              </div>
              <Button type="button" variant="secondary" onClick={agregarRedSocial}>
                + Agregar Red Social
              </Button>
            </div>

            {empresa.redes_sociales.length === 0 ? (
              <div
                style={{
                  padding: '1rem',
                  borderRadius: '8px',
                  background: 'var(--color-bg)',
                  textAlign: 'center',
                  fontSize: '0.84rem',
                  color: 'var(--color-text-muted)',
                }}
              >
                No hay redes sociales agregadas. Pulsa <strong>+ Agregar Red Social</strong> para añadir una.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '0.65rem' }}>
                {empresa.redes_sociales.map((red, idx) => (
                  <div
                    key={red.id || idx}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '8px',
                      background: 'var(--color-bg)',
                      border: '1px solid var(--color-border)',
                      display: 'grid',
                      gap: '0.55rem',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr auto', gap: '0.5rem', alignItems: 'center' }}>
                      <select
                        className="field-input"
                        value={red.plataforma || 'facebook'}
                        onChange={(e) => actualizarRedSocial(idx, 'plataforma', e.target.value)}
                      >
                        {PLATAFORMAS.map((p) => (
                          <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                      </select>
                      <input
                        className="field-input"
                        placeholder="Etiqueta (ej: Facebook Oficial)"
                        value={red.nombre || ''}
                        onChange={(e) => actualizarRedSocial(idx, 'nombre', e.target.value)}
                        required
                      />
                      <Button type="button" variant="danger" onClick={() => quitarRedSocial(idx)}>
                        Quitar
                      </Button>
                    </div>
                    <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        className="field-input"
                        style={{ flex: 1, minWidth: '220px' }}
                        placeholder="https://www.facebook.com/tu-bodega"
                        value={red.url || ''}
                        onChange={(e) => actualizarRedSocial(idx, 'url', e.target.value)}
                        required
                      />
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={red.activo !== false}
                          onChange={(e) => actualizarRedSocial(idx, 'activo', e.target.checked)}
                        />
                        Visible
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Barra inferior de guardado */}
      <div className="card" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
        <Button type="submit" disabled={saving}>
          {saving ? 'Guardando y sincronizando...' : '💾 Guardar Información de la Empresa'}
        </Button>
      </div>
    </form>
  );
}
