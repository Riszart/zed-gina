import './Input.css';

export function Input({ label, id, ...props }) {
  return (
    <div className="field-group">
      {label && <label className="field-label" htmlFor={id}>{label}</label>}
      <input id={id} className="field-input" {...props} />
    </div>
  );
}
