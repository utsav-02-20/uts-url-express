import { Eye, EyeOff, Search, X } from 'lucide-react';
import { useId, useState } from 'react';
import { cn } from '../../utils/cn.js';
import { IconButton } from './Button.jsx';

export function Field({ label, labelRight, hint, error, htmlFor, className, children }) {
  return (
    <div className={cn('ui-field', className)}>
      {(label || labelRight) && (
        <div className="ui-field-label-row">
          {label && (
            <label className="ui-label" htmlFor={htmlFor}>
              {label}
            </label>
          )}
          {labelRight}
        </div>
      )}
      {children}
      {error ? (
        <p className="ui-field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="ui-field-hint">{hint}</p>
      )}
    </div>
  );
}

export function Input({ invalid = false, className, ...props }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn('ui-input', invalid && 'ui-input-invalid', className)}
      {...props}
    />
  );
}

export function PasswordInput({ invalid = false, className, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="ui-input-wrap">
      <input
        type={visible ? 'text' : 'password'}
        aria-invalid={invalid || undefined}
        className={cn('ui-input ui-input-has-right', invalid && 'ui-input-invalid', className)}
        {...props}
      />
      <span className="ui-input-action-right">
        <IconButton
          label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff size={15} /> : <Eye size={15} />}
        </IconButton>
      </span>
    </div>
  );
}

export function Textarea({ invalid = false, className, ...props }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn('ui-textarea', invalid && 'ui-input-invalid', className)}
      {...props}
    />
  );
}

export function Select({ invalid = false, className, children, ...props }) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn('ui-select', invalid && 'ui-input-invalid', className)}
      {...props}
    >
      {children}
    </select>
  );
}

export function SearchInput({ value, onChange, onClear, placeholder = 'Search...', className, ...props }) {
  const id = useId();
  return (
    <div className={cn('ui-input-wrap', className)}>
      <span className="ui-input-icon-left" aria-hidden="true">
        <Search size={15} />
      </span>
      <input
        id={id}
        type="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={cn('ui-input ui-input-has-left', value && onClear && 'ui-input-has-right')}
        {...props}
      />
      {value && onClear && (
        <span className="ui-input-action-right">
          <IconButton label="Clear search" onClick={onClear}>
            <X size={14} />
          </IconButton>
        </span>
      )}
    </div>
  );
}
