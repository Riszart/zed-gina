import './Modal.css';
import { Button } from './Button';

export function Modal({ open, title, onClose, size = 'md', children }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-panel ${size === 'lg' ? 'modal-lg' : ''}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
        </div>
        {children}
      </div>
    </div>
  );
}
