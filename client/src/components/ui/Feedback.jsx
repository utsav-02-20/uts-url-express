import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export function Alert({ variant = 'info', action, className, children, ...props }) {
  const Icon = ALERT_ICONS[variant] ?? Info;
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('ui-alert', `ui-alert-${variant}`, className)}
      {...props}
    >
      <div className="ui-alert-body">
        <span className="ui-alert-icon" aria-hidden="true">
          <Icon size={15} />
        </span>
        <div>{children}</div>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('ui-empty', className)}>
      {Icon && (
        <span className="ui-empty-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
      )}
      <h3 className="ui-empty-title">{title}</h3>
      {description && <p className="ui-empty-description">{description}</p>}
      {action && <div className="ui-empty-action">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ width = '100%', height = 16, className }) {
  return (
    <span
      className={cn('ui-skeleton', className)}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function SkeletonRows({ rows = 4, height = 38, className }) {
  return (
    <div className={cn('ui-skeleton-stack', className)} role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <LoadingSkeleton key={i} height={height} />
      ))}
    </div>
  );
}

export function Avatar({ name, email, size = 32, className }) {
  const source = (name || email || '?').trim();
  const initials = source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <span
      className={cn('ui-avatar', className)}
      style={{ width: size, height: size }}
      aria-label={source}
    >
      {initials || '?'}
    </span>
  );
}
