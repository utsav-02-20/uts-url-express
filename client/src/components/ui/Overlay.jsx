import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn.js';
import { Button, IconButton } from './Button.jsx';

export function Tabs({ items, value, onChange, fullWidth = false, className }) {
  return (
    <div className={cn('ui-tabs', fullWidth && 'ui-tabs-full', className)} role="tablist">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn('ui-tab', active && 'ui-tab-active')}
            onClick={() => onChange?.(item.value)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function Breadcrumb({ items, className }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('ui-breadcrumb', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={item.label} className="ui-breadcrumb">
            {idx > 0 && (
              <span className="ui-breadcrumb-sep" aria-hidden="true">
                /
              </span>
            )}
            {isLast ? (
              <span className="ui-breadcrumb-current" aria-current="page">
                {item.label}
              </span>
            ) : item.href ? (
              <a href={item.href}>{item.label}</a>
            ) : (
              <span>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function Pagination({ page, totalPages, total, loading = false, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="ui-pagination">
      <span className="ui-pagination-info">
        Page {page} of {totalPages}
        {typeof total === 'number' ? ` · ${total} total` : ''}
      </span>
      <div className="ui-pagination-controls">
        <Button
          size="sm"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange?.(page - 1)}
        >
          <ChevronLeft size={14} />
          Previous
        </Button>
        <Button
          size="sm"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
}

export function Tooltip({ content, children, className }) {
  return (
    <span className={cn('ui-tooltip-wrap', className)}>
      {children}
      <span className="ui-tooltip" role="tooltip">
        {content}
      </span>
    </span>
  );
}

export function Dropdown({ trigger, align = 'right', children, className }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className={cn('ui-dropdown', className)} ref={rootRef}>
      <span onClick={() => setOpen((o) => !o)}>{trigger}</span>
      {open && (
        <div
          role="menu"
          className={cn('ui-dropdown-menu', align === 'left' && 'ui-dropdown-menu-left')}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, description, footer, size = 'md', children }) {
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="ui-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn('ui-modal', size === 'lg' && 'ui-modal-lg')}
      >
        <div className="ui-modal-head">
          <div>
            {title && <h2 className="ui-modal-title">{title}</h2>}
            {description && <p className="ui-modal-description">{description}</p>}
          </div>
          <IconButton label="Close dialog" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        {children}
        {footer && <div className="ui-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title = 'Confirm action',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={variant} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
