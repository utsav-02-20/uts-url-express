import { cn } from '../../utils/cn.js';

export function Card({ title, description, action, compact = false, className, children, ...props }) {
  return (
    <section className={cn('ui-card', compact && 'ui-card-compact', className)} {...props}>
      {(title || description || action) && (
        <div className="ui-card-head">
          <div>
            {title && <h2 className="ui-card-title">{title}</h2>}
            {description && <p className="ui-card-description">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, comparison, trend, icon: Icon, className }) {
  return (
    <Card compact className={cn('ui-stat-card', className)}>
      <div className="ui-stat-head">
        <span>{label}</span>
        {Icon && <Icon size={15} aria-hidden="true" />}
      </div>
      <div className="ui-stat-value">{value}</div>
      {(trend || comparison) && (
        <div className="ui-stat-meta">
          {trend && <span className="ui-stat-trend">{trend}</span>}
          {comparison && <span>{comparison}</span>}
        </div>
      )}
    </Card>
  );
}
