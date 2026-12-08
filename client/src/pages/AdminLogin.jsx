import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BRAND, DEMO_MODE } from '../config/brand';
import { User, Key, ArrowRight, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';

// Full-page admin sign-in, shown at /admin when nobody is logged in.
export default function AdminLogin({ onSuccess }) {
  const { login, loading } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const res = await login(username.trim(), password);
    if (res.success) {
      onSuccess?.();
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <div className="bg-brand-800 h-44 sm:h-56 w-full" />
      <div className="mmsu-rule" />

      <div className="flex-1 flex items-start justify-center px-4 -mt-32 sm:-mt-40 pb-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-3">
            <img src={BRAND.logo} alt={`${BRAND.university} seal`} className="w-20 h-20 mx-auto" />
            <div>
              <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">
                {BRAND.appName} <span className="text-brand-700">{BRAND.universityShort}</span> Admin
              </h1>
              <p className="text-sm text-gray-600 mt-1">Sign in to manage events and attendance.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 mt-px" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-username" className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                <User className="w-4 h-4 text-gray-500" />
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white border border-gray-300 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                <Key className="w-4 h-4 text-gray-500" />
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 rounded-xl bg-white border border-gray-300 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-base bg-brand-700 hover:bg-brand-800 text-white shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            {DEMO_MODE && (
              <div className="p-3 rounded-xl bg-gold-50 border border-gold-200 text-xs text-gray-700 space-y-1">
                <div className="font-semibold text-gray-900">Demo accounts (demo mode only)</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <button type="button" className="underline cursor-pointer" onClick={() => { setUsername('admin'); setPassword('admin123'); }}>
                    admin / admin123
                  </button>
                  <button type="button" className="underline cursor-pointer" onClick={() => { setUsername('superadmin'); setPassword('super123'); }}>
                    superadmin / super123
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="text-center">
            <a href="/" className="text-sm font-semibold text-brand-700 hover:underline">← Back to student page</a>
          </div>
        </div>
      </div>
    </div>
  );
}
