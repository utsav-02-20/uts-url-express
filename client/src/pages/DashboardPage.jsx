import { Check, Copy, Link2, LogOut, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createShortUrl, deleteShortUrl, listShortUrls, logoutUser } from '../api.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LinkTypeBadge,
  Logo,
  Pagination,
  SkeletonRows,
} from '../components/ui/index.js';
import { detectLinkType } from '../utils/linkType.js';

function formatDate(iso) {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function isExpired(iso) {
  if (!iso) return false;
  return new Date(iso).getTime() <= Date.now();
}

export function DashboardPage({ user, onLoggedOut }) {
  const [longUrl, setLongUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');
  const [createdBanner, setCreatedBanner] = useState(null);

  const loadLinks = useCallback(async (targetPage) => {
    setLoading(true);
    setError('');
    try {
      const data = await listShortUrls(targetPage);
      setItems(data.items ?? []);
      setPage(data.page ?? targetPage);
      setPageSize(data.pageSize ?? 20);
      setTotal(data.total ?? 0);
    } catch (err) {
      setError(err.message || 'Failed to load links');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLinks(page);
  }, [loadLinks, page]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setCreatedBanner(null);
    setCreating(true);
    try {
      const created = await createShortUrl(longUrl.trim(), expiresAt || undefined);
      setLongUrl('');
      setExpiresAt('');
      setCreatedBanner(created);
      if (page !== 1) {
        setPage(1);
      } else {
        await loadLinks(1);
      }
    } catch (err) {
      setError(err.message || 'Failed to create short link');
    } finally {
      setCreating(false);
    }
  }

  async function handleCopy(item) {
    try {
      await navigator.clipboard.writeText(item.shortUrl);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 1500);
    } catch {
      setError('Could not copy link to clipboard');
    }
  }

  async function handleDelete(id) {
    setError('');
    setDeletingId(id);
    try {
      await deleteShortUrl(id);
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await loadLinks(page);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete short link');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    await logoutUser().catch(() => {});
    onLoggedOut();
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const previewType = longUrl.trim() ? detectLinkType(longUrl) : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Logo size={24} />
        <div className="topbar-actions">
          <span className="user-pill">{user?.email ?? 'Signed in'}</span>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut size={14} />
            Log out
          </Button>
        </div>
      </header>

      <main className="container">
        <Card title="Create a short link" description="Turn a long URL into a short, shareable link.">
          <form onSubmit={handleCreate} className="create-form">
            <Field
              label="Destination URL"
              htmlFor="create-long-url"
              className="field-grow"
              labelRight={
                previewType && (
                  <span className="preview-type">
                    Type: <LinkTypeBadge type={previewType} />
                  </span>
                )
              }
            >
              <Input
                id="create-long-url"
                type="url"
                required
                placeholder="https://example.com/your-long-url"
                value={longUrl}
                onChange={(e) => setLongUrl(e.target.value)}
              />
            </Field>

            <Field label="Expires at (optional)" htmlFor="create-expires-at">
              <Input
                id="create-expires-at"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </Field>

            <Button type="submit" variant="primary" loading={creating}>
              {creating ? 'Creating...' : 'Shorten'}
            </Button>
          </form>

          {createdBanner && (
            <div style={{ marginTop: 14 }}>
              <Alert
                variant="success"
                action={
                  <Button size="sm" onClick={() => handleCopy(createdBanner)}>
                    {copiedId === createdBanner.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === createdBanner.id ? 'Copied' : 'Copy'}
                  </Button>
                }
              >
                <span className="created-info">
                  <span>Created:</span>
                  <a href={createdBanner.shortUrl} target="_blank" rel="noreferrer">
                    {createdBanner.shortUrl}
                  </a>
                  <LinkTypeBadge type={createdBanner.linkType} />
                </span>
              </Alert>
            </div>
          )}

          {error && (
            <div style={{ marginTop: 14 }}>
              <Alert variant="error">{error}</Alert>
            </div>
          )}
        </Card>

        <Card
          title="Your links"
          action={<span className="muted">{total} total</span>}
        >
          {loading ? (
            <SkeletonRows rows={4} height={40} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Link2}
              title="You haven't created any links yet."
              description="Paste a destination URL above to generate your first short link."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Short link</th>
                    <th>Type</th>
                    <th>Destination</th>
                    <th>Clicks</th>
                    <th>Expires</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const expired = isExpired(item.expiresAt);
                    const copied = copiedId === item.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          <a
                            href={item.shortUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="code-link"
                          >
                            {item.code}
                          </a>
                        </td>
                        <td>
                          <LinkTypeBadge type={item.linkType} />
                        </td>
                        <td className="dest-cell" title={item.longUrl}>
                          {item.longUrl}
                        </td>
                        <td className="num-cell">{item.clicks}</td>
                        <td>
                          {expired ? (
                            <Badge variant="error">Expired</Badge>
                          ) : (
                            <span className="muted-small">{formatDate(item.expiresAt)}</span>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            <Button size="sm" onClick={() => handleCopy(item)}>
                              {copied ? <Check size={13} /> : <Copy size={13} />}
                              {copied ? 'Copied' : 'Copy'}
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              loading={deletingId === item.id}
                              onClick={() => handleDelete(item.id)}
                            >
                              {deletingId !== item.id && <Trash2 size={13} />}
                              {deletingId === item.id ? 'Deleting...' : 'Delete'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            loading={loading}
            onPageChange={setPage}
          />
        </Card>
      </main>
    </div>
  );
}
