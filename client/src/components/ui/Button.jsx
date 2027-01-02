import { cn } from '../../utils/cn.js';

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'ui-btn',
        `ui-btn-${variant}`,
        size !== 'md' && `ui-btn-${size}`,
        fullWidth && 'ui-btn-full',
        className,
      )}
      {...props}
    >
      {loading && <span className="ui-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  bordered = false,
  type = 'button',
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn('ui-icon-btn', bordered && 'ui-icon-btn-bordered', className)}
      {...props}
    >
      {children}
    </button>
  );
}
