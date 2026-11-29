import React, { useState } from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';
import { login, demoLogin } from './apiClient';

export function LoginScreen({ onLoginSuccess, onBack, isDemoMode = true }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await login(email.trim(), password);
      onLoginSuccess?.(data.user, data.token);
    } catch (err) {
      setError(err.message || 'Sign-in failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const data = await demoLogin();
      onLoginSuccess?.(data.user, data.token);
    } catch (err) {
      setError(err.message || 'Demo login unavailable.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '520px', margin: '0 auto', padding: '1.5rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <Card elevation={2} title="Staff Sign In (Nurse / Doctor)">
        {isDemoMode && (
          <StatusBanner
            status="offline"
            message="Demo data only — seeded accounts are for clinic evaluation."
          />
        )}
        {error && <StatusBanner status="error" message={error} />}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label htmlFor="login-email" style={{ display: 'block', fontWeight: '700', color: COLORS.textPrimary, marginBottom: '0.4rem' }}>
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nurse@aarogya.in or doctor@aarogya.in"
              autoComplete="username"
              style={{
                width: '100%',
                minHeight: '56px',
                padding: '0.75rem 1rem',
                borderRadius: '12px',
                border: `2px solid ${COLORS.borderCard}`,
                fontSize: '1.05rem',
                backgroundColor: '#FFFFFF'
              }}
            />
          </div>

          <div>
            <label htmlFor="login-password" style={{ display: 'block', fontWeight: '700', color: COLORS.textPrimary, marginBottom: '0.4rem' }}>
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              style={{
                width: '100%',
                minHeight: '56px',
                padding: '0.75rem 1rem',
                borderRadius: '12px',
                border: `2px solid ${COLORS.borderCard}`,
                fontSize: '1.05rem',
                backgroundColor: '#FFFFFF'
              }}
            />
          </div>

          <Button type="submit" variant="primary" size="xl" fullWidth={true} disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          {isDemoMode && (
            <Button variant="secondary" size="lg" onClick={handleQuickDemo} disabled={isLoading}>
              Try Demo Nurse
            </Button>
          )}
          {onBack && (
            <Button variant="secondary" size="lg" onClick={onBack}>
              Back
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
