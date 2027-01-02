import { cn } from '../../utils/cn.js';
import { getLinkTypeLabel } from '../../utils/linkType.js';

export function Badge({ variant = 'default', className, children, ...props }) {
  return (
    <span
      className={cn('ui-badge', variant !== 'default' && `ui-badge-${variant}`, className)}
      {...props}
    >
      {children}
    </span>
  );
}

export function LinkTypeBadge({ type = 'url', className }) {
  const safeType = type || 'url';
  const variant = safeType === 'pdf' ? 'error' : safeType === 'url' ? 'default' : 'outline';
  return (
    <Badge variant={variant} className={className}>
      {getLinkTypeLabel(safeType)}
    </Badge>
  );
}
