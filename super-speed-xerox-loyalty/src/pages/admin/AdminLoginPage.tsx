import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import logoUrl from '../../assets/logo.jpg';
import { BackendNotConnectedBanner, ErrorBanner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { isBackendConfigured } from '../../services/api';

export function AdminLoginPage() {
  const { isAuthenticated, login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/admin';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isBackendConfigured()) {
      setError(
        'Cannot authenticate: Google Apps Script backend URL (VITE_GAS_API_URL) is not configured yet.'
      );
      return;
    }

    if (!username.trim() || !password) {
      setError('Please enter both admin username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-gradient px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center text-white">
          <img
            src={logoUrl}
            alt="SUPER SPEED XEROX"
            className="mx-auto h-16 w-16 rounded-full border-2 border-gold-400 bg-white object-cover shadow-lg"
          />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Admin Portal Login</h1>
          <p className="mt-1 text-xs font-medium text-gold-200">
            SUPER SPEED XEROX • Loyalty Points & Member Control
          </p>
        </div>

        {!isBackendConfigured() && <BackendNotConnectedBanner />}

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-gold-400/30 bg-white p-7 shadow-premium space-y-5"
        >
          <div className="flex items-center gap-2 rounded-xl bg-royal-50 px-3.5 py-2.5 text-xs font-semibold text-royal-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-royal-700" />
            <span>Protected by server-side Apps Script session authorization</span>
          </div>

          {error && <ErrorBanner message={error} />}

          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Admin Username or Email
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              required
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-navy-900 focus:border-royal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-200"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-4 pr-11 text-sm font-medium text-navy-900 focus:border-royal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-gold-300 shadow-sm transition hover:bg-royal-900 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Signing In...' : 'Sign In to Admin Panel'}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-500">
            Credentials are verified exclusively on the Google Apps Script server using salted
            iterated SHA-256 hashes. Failed attempts lock temporarily.
          </p>
        </form>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-200 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customer Website
          </Link>
        </div>
      </div>
    </div>
  );
}
