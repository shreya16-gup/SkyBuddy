import React, { useState } from 'react';
import { LogOut, User, X } from 'lucide-react';
import { apiRequest } from '../utils/api.js';

export default function AuthModal({
  open,
  user,
  prefs,
  onClose,
  onAuthSuccess,
  onLogout,
  onUpdatePrefs
}) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [companionName, setCompanionName] = useState(prefs?.companionName || 'Pip');
  const [tempUnit, setTempUnit] = useState(prefs?.tempUnit || 'C');
  const [windUnit, setWindUnit] = useState(prefs?.windUnit || 'kmh');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      if (mode === 'register') {
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password })
        });
        onAuthSuccess(data.user);
        onClose();
      } else {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password })
        });
        onAuthSuccess(data.user);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      await onUpdatePrefs({ tempUnit, windUnit, companionName });
      setStatusMsg('Preferences saved!');
    } catch (err) {
      setError(err.message || 'Could not save preferences.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Account and Preferences">
      <div className="modal-card">
        <div className="modal-head">
          <div className="section-title-row">
            <User size={18} />
            <h3>{user ? `Explorer ${user.username}` : 'SkyBuddy Account'}</h3>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert-banner warning">{error}</div>}
        {statusMsg && <div className="alert-banner success">{statusMsg}</div>}

        {user ? (
          <div className="account-body">
            <div className="account-summary">
              <div>
                <strong>{user.username}</strong>
                <span>{user.email}</span>
              </div>
              <span className="level-pill">
                Lv.{user.level} · {user.xp} XP
              </span>
            </div>

            <form onSubmit={handleSavePrefs} className="prefs-form">
              <label>
                <span>Companion Name</span>
                <input
                  type="text"
                  maxLength={20}
                  value={companionName}
                  onChange={(e) => setCompanionName(e.target.value)}
                />
              </label>
              <div className="prefs-row">
                <label>
                  <span>Temperature</span>
                  <select value={tempUnit} onChange={(e) => setTempUnit(e.target.value)}>
                    <option value="C">Celsius (°C)</option>
                    <option value="F">Fahrenheit (°F)</option>
                  </select>
                </label>
                <label>
                  <span>Wind Speed</span>
                  <select value={windUnit} onChange={(e) => setWindUnit(e.target.value)}>
                    <option value="kmh">km/h</option>
                    <option value="mph">mph</option>
                  </select>
                </label>
              </div>
              <div className="modal-actions">
                <button type="submit" className="btn-primary" disabled={busy}>
                  {busy ? 'Saving...' : 'Save Preferences'}
                </button>
                <button type="button" className="btn-secondary" onClick={onLogout}>
                  <LogOut size={15} /> Log Out
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <div className="auth-tabs">
              <button
                type="button"
                className={mode === 'login' ? 'active' : ''}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={mode === 'register' ? 'active' : ''}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {mode === 'register' ? (
                <>
                  <label>
                    <span>Username</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="meadow_walker"
                    />
                  </label>
                  <label>
                    <span>Email</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </label>
                </>
              ) : (
                <label>
                  <span>Email or Username</span>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="meadow_walker"
                  />
                </label>
              )}

              <label>
                <span>Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </label>

              <button type="submit" className="btn-primary full-width" disabled={busy}>
                {busy ? 'Please wait...' : mode === 'register' ? 'Create SkyBuddy Account' : 'Sign In'}
              </button>
            </form>

            <div className="guest-divider">
              <span>Or continue in Guest Mode (stored locally in browser)</span>
              <button type="button" className="btn-ghost-sm" onClick={onClose}>
                Stay as Guest
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
