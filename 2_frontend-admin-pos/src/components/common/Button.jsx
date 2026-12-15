import './Button.css';

export function Button({ variant = 'primary', block = false, className = '', children, ...props }) {
  return (
    <button
      className={`btn btn-${variant} ${block ? 'btn-block' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
