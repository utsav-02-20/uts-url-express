import { useState } from 'react';
import { loginUser, registerUser } from '../api.js';
import { Alert, Button, Card, Field, Input, Logo, PasswordInput, Tabs } from '../components/ui/index.js';

const AUTH_TABS = [
  { value: 'login', label: 'Log in' },
  { value: 'register', label: 'Register' },
];

export function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      if (isRegister) {
        await registerUser(email, password);
        setNotice('Account created. Signing you in...');
      }
      const data = await loginUser(email, password);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <Card className="auth-card">
        <div className="auth-header">
          <Logo size={26} />
          <p className="auth-subtitle">
            {isRegister
              ? 'Create an account to shorten and track links.'
              : 'Short links. Clear insights.'}
          </p>
        </div>

        <div className="stack">
          <Tabs items={AUTH_TABS} value={mode} onChange={switchMode} fullWidth />

          <form onSubmit={handleSubmit} className="stack">
            <Field label="Email" htmlFor="auth-email">
              <Input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            <Field label="Password" htmlFor="auth-password">
              <PasswordInput
                id="auth-password"
                required
                minLength={isRegister ? 8 : 1}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>

            {error && <Alert variant="error">{error}</Alert>}
            {notice && <Alert variant="info">{notice}</Alert>}

            <Button type="submit" variant="primary" fullWidth loading={submitting}>
              {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
            </Button>
          </form>
        </div>
      </Card>
    </main>
  );
}
