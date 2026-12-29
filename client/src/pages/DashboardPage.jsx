import { useCallback, useEffect, useState } from 'react';
import { createShortUrl, deleteShortUrl, listShortUrls, logoutUser } from '../api.js';
import { detectLinkType, getLinkTypeLabel } from '../utils/linkType.js';

function TypeBadge({ type }) {
  const safeType = type || 'url';
  return (
    <span className={`badge type-badge type-${safeType}`}>
      {getLinkTypeLabel(safeType)}
    </span>
  );
}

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
        <div className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <h1>ShortLink</h1>
        </div>
        <div className="topbar-actions">
          <span className="user-pill">{user?.email ?? 'Signed in'}</span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="container">
        <section className="card">
          <h2>Create a short link</h2>
          <form onSubmit={handleCreate} className="create-form">
            <label className="field field-grow">
              <span className="field-label-row">
                <span>Destination URL</span>
                {previewType && (
                  <span className="preview-type">
                    Type: <TypeBadge type={previewType} />
                  </span>
                )}
              </span>
              <input
                type="url"
                required
                placeholder="https://example.com/very/long/url"
                value={longUrl}
                onChange={(e) => setLongUrl(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Expires at (optional)</span>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </label>

            <button type="submit" className="btn btn-primary create-btn" disabled={creating}>
              {creating ? 'Creating...' : 'Shorten'}
            </button>
          </form>

          {createdBanner && (
            <div className="alert alert-success created-row">
              <span className="created-info">
                Created:{' '}
                <a href={createdBanner.shortUrl} target="_blank" rel="noreferrer">
                  {createdBanner.shortUrl}
                </a>
                <TypeBadge type={createdBanner.linkType} />
              </span>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => handleCopy(createdBanner)}
              >
                {copiedId === createdBanner.id ? 'Copied!' : 'Copy'}
              </button>
            </div>
          )}

          {error && <p className="alert alert-error" role="alert">{error}</p>}
        </section>

        <section className="card">
          <div className="section-head">
            <h2>Your links</h2>
            <span className="muted">{total} total</span>
          </div>

          {loading ? (
            <p className="empty-state">Loading links...</p>
          ) : items.length === 0 ? (
            <p className="empty-state">No links yet. Create your first short link above.</p>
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
                          <TypeBadge type={item.linkType} />
                        </td>
                        <td className="dest-cell" title={item.longUrl}>
                          {item.longUrl}
                        </td>
                        <td className="num-cell">{item.clicks}</td>
                        <td>
                          {expired ? (
                            <span className="badge badge-expired">Expired</span>
                          ) : (
                            <span className="muted-small">{formatDate(item.expiresAt)}</span>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-small"
                              onClick={() => handleCopy(item)}
                            >
                              {copiedId === item.id ? 'Copied!' : 'Copy'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-small btn-danger"
                              disabled={deletingId === item.id}
                              onClick={() => handleDelete(item.id)}
                            >
                              {deletingId === item.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-small"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span className="muted-small">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-small"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
