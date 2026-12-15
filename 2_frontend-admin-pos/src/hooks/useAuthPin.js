import { useState } from 'react';
import { apiRequest } from '../api/client';

export function useAuthPin(onSuccess) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const appendDigit = (digit) => {
    if (pin.length < 6) setPin((p) => p + digit);
  };

  const clearPin = () => setPin('');
  const backspace = () => setPin((p) => p.slice(0, -1));

  const submitPin = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/login-pin', {
        method: 'POST',
        body: { username, pin },
      });
      onSuccess(res.token, res.usuario);
    } catch (err) {
      setError(err.message);
      setPin('');
    } finally {
      setSubmitting(false);
    }
  };

  return { username, setUsername, pin, appendDigit, clearPin, backspace, submitPin, error, submitting };
}
