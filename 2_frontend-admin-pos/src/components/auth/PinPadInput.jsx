import './PinPadInput.css';
import { useAuthPin } from '../../hooks/useAuthPin';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

export function PinPadInput({ onSuccess }) {
  const { username, setUsername, pin, appendDigit, clearPin, backspace, submitPin, error, submitting } =
    useAuthPin(onSuccess);

  return (
    <form onSubmit={submitPin}>
      <Input
        id="cajero-user"
        label="Usuario Cajero"
        placeholder="Ej: cajero_juan"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <div className="pin-dots">{pin ? '•'.repeat(pin.length) : 'INGRESE PIN'}</div>
      <div className="pin-grid">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
          <button type="button" key={n} className="pin-key" onClick={() => appendDigit(n)}>
            {n}
          </button>
        ))}
        <button type="button" className="pin-key" onClick={clearPin}>C</button>
        <button type="button" className="pin-key" onClick={() => appendDigit('0')}>0</button>
        <button type="button" className="pin-key" onClick={backspace}>⌫</button>
      </div>
      {error && <p style={{ color: 'var(--color-danger)', marginBottom: '0.6rem', fontSize: '0.88rem' }}>{error}</p>}
      <Button type="submit" block disabled={submitting || !username || pin.length < 4}>
        {submitting ? 'Validando PIN...' : 'Ingresar a Caja (PIN)'}
      </Button>
    </form>
  );
}
