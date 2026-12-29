import { useEffect, useState } from 'react';
import { refreshOnce, setUnauthorizedHandler } from './api.js';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';

export function App() {
  const [booting, setBooting] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthenticated(false);
      setUser(null);
    });

    let active = true;
    refreshOnce()
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch(() => {
        if (active) {
          setAuthenticated(false);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  if (booting) {
    return (
      <main className="auth-shell">
        <p className="muted">Restoring session...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <AuthPage
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser ?? null);
          setAuthenticated(true);
        }}
      />
    );
  }

  return (
    <DashboardPage
      user={user}
      onLoggedOut={() => {
        setAuthenticated(false);
        setUser(null);
      }}
    />
  );
}
