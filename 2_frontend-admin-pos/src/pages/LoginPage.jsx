import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { PinPadInput } from '../components/auth/PinPadInput';
import { PasswordForm } from '../components/auth/PasswordForm';
import { SetupOwnerForm } from '../components/auth/SetupOwnerForm';

export function LoginPage() {
  const { needsSetup, setAuthenticated } = useAuth();
  const [tab, setTab] = useState('pin');

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <img
            src="/logo-zedgina.png"
            alt="ZED-GINA — Tu Bodega de Confianza"
            style={{ maxWidth: '240px', width: '100%', height: 'auto', borderRadius: '8px', marginBottom: '0.4rem' }}
          />
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
            Sistema SmartPOS & Gestión — Huaycán, Ate Vitarte
          </p>
        </div>

        {needsSetup ? (
          <SetupOwnerForm onSuccess={setAuthenticated} />
        ) : (
          <>
            <div className="pills-row" style={{ marginBottom: '1rem', justifyContent: 'center' }}>
              <button type="button" className={`pill-btn ${tab === 'pin' ? 'active' : ''}`} onClick={() => setTab('pin')}>
                Cajero (PIN Rápido)
              </button>
              <button type="button" className={`pill-btn ${tab === 'pass' ? 'active' : ''}`} onClick={() => setTab('pass')}>
                Dueño / Administrador
              </button>
            </div>
            {tab === 'pin' ? (
              <PinPadInput onSuccess={setAuthenticated} />
            ) : (
              <PasswordForm onSuccess={setAuthenticated} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
