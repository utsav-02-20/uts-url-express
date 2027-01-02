import { cn } from '../../utils/cn.js';

export function Checkbox({ label, className, ...props }) {
  return (
    <label className={cn('ui-checkbox-label', className)}>
      <input type="checkbox" className="ui-checkbox" {...props} />
      {label && <span>{label}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled = false, className }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      className={cn('ui-switch', className)}
      onClick={() => onChange?.(!checked)}
    >
      <span className="ui-switch-thumb" aria-hidden="true" />
    </button>
  );
}
