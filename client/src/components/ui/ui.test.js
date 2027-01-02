import { Link2 } from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  Alert,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Field,
  IconButton,
  Input,
  LinkTypeBadge,
  Logo,
  Pagination,
  PasswordInput,
  SearchInput,
  SkeletonRows,
  StatCard,
  Switch,
  Tabs,
  Tooltip,
} from './index.js';

describe('CRUMS UI Design System', () => {
  it('renders CRUMS Logo with and without wordmark', () => {
    const full = renderToStaticMarkup(createElement(Logo));
    expect(full).toContain('CRUMS');
    expect(full).toContain('<svg');

    const markOnly = renderToStaticMarkup(createElement(Logo, { showWordmark: false }));
    expect(markOnly).not.toContain('CRUMS');
    expect(markOnly).toContain('<svg');
  });

  it('renders Button loading/disabled state and accessible IconButton', () => {
    const btn = renderToStaticMarkup(
      createElement(Button, { variant: 'primary', loading: true }, 'Save'),
    );
    expect(btn).toContain('disabled=""');
    expect(btn).toContain('aria-busy="true"');
    expect(btn).toContain('ui-spinner');

    const iconBtn = renderToStaticMarkup(
      createElement(IconButton, { label: 'Close' }, 'x'),
    );
    expect(iconBtn).toContain('aria-label="Close"');
  });

  it('renders Field with accessible error alert and inputs', () => {
    const fieldHtml = renderToStaticMarkup(
      createElement(
        Field,
        { label: 'Email', htmlFor: 'email', error: 'Invalid email' },
        createElement(Input, { id: 'email', invalid: true }),
      ),
    );
    expect(fieldHtml).toContain('for="email"');
    expect(fieldHtml).toContain('aria-invalid="true"');
    expect(fieldHtml).toContain('role="alert"');
    expect(fieldHtml).toContain('Invalid email');

    const pwd = renderToStaticMarkup(createElement(PasswordInput, { id: 'pw' }));
    expect(pwd).toContain('type="password"');
    expect(pwd).toContain('Show password');

    const search = renderToStaticMarkup(
      createElement(SearchInput, { value: 'abc', onChange: () => {}, onClear: () => {} }),
    );
    expect(search).toContain('Clear search');
  });

  it('renders Card, StatCard, Badge, LinkTypeBadge, Alert, EmptyState, Skeleton, Avatar', () => {
    const stat = renderToStaticMarkup(
      createElement(StatCard, {
        label: 'Total Links',
        value: '128',
        trend: '+12%',
        comparison: 'vs last month',
        icon: Link2,
      }),
    );
    expect(stat).toContain('Total Links');
    expect(stat).toContain('128');

    const card = renderToStaticMarkup(
      createElement(Card, { title: 'Links', description: 'All links' }, 'Body'),
    );
    expect(card).toContain('Links');
    expect(card).toContain('All links');

    expect(renderToStaticMarkup(createElement(Badge, { variant: 'success' }, 'Active'))).toContain(
      'ui-badge-success',
    );
    expect(renderToStaticMarkup(createElement(LinkTypeBadge, { type: 'pdf' }))).toContain('PDF');

    const alert = renderToStaticMarkup(createElement(Alert, { variant: 'error' }, 'Oops'));
    expect(alert).toContain('role="alert"');

    const empty = renderToStaticMarkup(
      createElement(EmptyState, { icon: Link2, title: 'Nothing here' }),
    );
    expect(empty).toContain('Nothing here');

    const skel = renderToStaticMarkup(createElement(SkeletonRows, { rows: 3 }));
    expect(skel).toContain('aria-label="Loading"');

    const avatar = renderToStaticMarkup(createElement(Avatar, { email: 'alice.smith@example.com' }));
    expect(avatar).toContain('>AS<');
  });

  it('renders Checkbox, Switch, Tabs, Breadcrumb, Pagination, and Tooltip', () => {
    expect(renderToStaticMarkup(createElement(Checkbox, { label: 'Remember me' }))).toContain(
      'Remember me',
    );
    expect(
      renderToStaticMarkup(createElement(Switch, { checked: true, label: 'Dark mode' })),
    ).toContain('aria-checked="true"');

    const tabs = renderToStaticMarkup(
      createElement(Tabs, {
        items: [
          { value: 'a', label: 'Tab A' },
          { value: 'b', label: 'Tab B' },
        ],
        value: 'a',
        onChange: () => {},
      }),
    );
    expect(tabs).toContain('aria-selected="true"');
    expect(tabs).toContain('Tab B');

    const crumb = renderToStaticMarkup(
      createElement(Breadcrumb, {
        items: [{ label: 'Dashboard', href: '/' }, { label: 'Links' }],
      }),
    );
    expect(crumb).toContain('aria-current="page"');

    const hiddenPager = renderToStaticMarkup(
      createElement(Pagination, { page: 1, totalPages: 1, total: 5 }),
    );
    expect(hiddenPager).toBe('');

    const pager = renderToStaticMarkup(
      createElement(Pagination, { page: 2, totalPages: 4, total: 72 }),
    );
    expect(pager).toContain('Page 2 of 4');
    expect(pager).toContain('72 total');

    const tip = renderToStaticMarkup(createElement(Tooltip, { content: 'Copy' }, 'btn'));
    expect(tip).toContain('role="tooltip"');
  });
});
