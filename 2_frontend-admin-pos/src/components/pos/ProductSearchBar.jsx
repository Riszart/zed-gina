import { forwardRef } from 'react';
import { Input } from '../common/Input';

export const ProductSearchBar = forwardRef(function ProductSearchBar({ value, onChange }, ref) {
  return (
    <div style={{ flex: 1 }}>
      <input
        ref={ref}
        className="field-input"
        placeholder="Escanear código de barras o buscar producto... (F2)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
});
