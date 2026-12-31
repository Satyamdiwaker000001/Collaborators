import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { BrandMark } from '@/components/shared/BrandMark';
import { usePublicPortalStatus } from '@/features/landing/hooks/usePublicRecruitment';
import { syncThemeForRoute } from '@/stores/themeStore';

const ORGS = ['RBMI', 'RBCET', 'Nucleus Cell', 'SDC'] as const;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, checkSession, isAuthenticated, user } = useAuthStore();
  const { data: portalStatus } = usePublicPortalStatus();
  const hasScheduledExam = Boolean(portalStatus?.hasScheduledExam);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const [email, setEmail] = useState('');

  useEffect(() => {
    syncThemeForRoute('/login');
    return () => {
      syncThemeForRoute(window.location.pathname);
    };
  }, []);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    checkSession()
      .then((existingUser) => {
        if (existingUser) {
          navigate('/dashboard', { replace: true });
        }
      })
      .finally(() => {
        setIsCheckingSession(false);
      });
  }, [checkSession, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response: any = await apiClient.post('/auth/login', {
        email: cleanEmail,
        password,
        rememberMe,
      });

      if (response?.data?.principal) {
        if (response?.data?.token) {
          localStorage.setItem('auth_token', response.data.token);
        }
        setUser(response.data.principal);
        navigate('/dashboard', { replace: true });
      } else {
        setError('Authentication succeeded but session payload was incomplete.');
      }
    } catch (err: any) {
      console.error('[Login Error Debug]:', err);
      const msg =
        err?.error?.message ||
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Invalid email or password. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#fbfbf9] text-[#111111] antialiased flex flex-col">
      {/* Frosted Top Navbar (exact match to LandingPage) */}
      <header className="shrink-0 w-full bg-[#fbfbf9]/85 backdrop-blur-md border-b border-black/[0.05]">
        <div className="w-full px-4 sm:px-8 lg:px-14 h-14 sm:h-16 flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex shrink-0">
            <BrandMark size="md" subtitle="SDC · RBCET" />
          </Link>

          <div className="flex items-center gap-2">
            {hasScheduledExam && (
              <Link
                to="/exam-portal"
                className="hidden sm:inline-flex h-9 items-center rounded-full px-4 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-black/[0.04] transition-colors"
              >
                Exam Portal
              </Link>
            )}
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#f3f3ef] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main: Obsidian Outer Frame + Crisp White Sign-In Form (matches LandingPage Apply Section) */}
      <main className="flex-1 w-full px-3 sm:px-8 lg:px-14 py-4 sm:py-10 flex items-center justify-center overflow-x-hidden">
        <div className="w-full max-w-5xl rounded-[24px] sm:rounded-[36px] bg-[#111111] p-4 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center shadow-[0_28px_70px_-30px_rgba(17,17,17,0.35)]">
          {/* Left Panel */}
          <div className="lg:col-span-6 text-white space-y-2.5 sm:space-y-6 px-1 sm:px-0">
            <span className="hidden sm:inline-flex items-center rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90">
              Software Development Cell · RBCET
            </span>

            <div className="space-y-1.5 sm:space-y-3">
              <h1 className="text-2xl sm:text-5xl font-semibold tracking-[-0.035em] leading-[1.06]">
                Welcome back
              </h1>
              <p className="text-xs sm:text-base text-white/70 leading-relaxed max-w-md">
                Sign in with your email and password to view your teams, tasks, and updates.
              </p>
            </div>

            {/* Compact Organization Arrow Pill Chain */}
            <div className="hidden sm:flex items-center flex-wrap gap-1.5 pt-4 border-t border-white/10">
              {ORGS.map((org, idx) => (
                <React.Fragment key={org}>
                  <span className="rounded-full bg-white/[0.08] px-3 py-1 text-[11px] font-medium text-white/85">
                    {org}
                  </span>
                  {idx < ORGS.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-white/40" aria-hidden="true" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Right Panel: Crisp White Form Card */}
          <div className="lg:col-span-6 w-full min-w-0 rounded-[20px] sm:rounded-[28px] bg-white p-5 sm:p-8 text-[#111111] space-y-4 sm:space-y-5">
            <div className="space-y-0.5 sm:space-y-1">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-[#111111]">
                Sign in
              </h2>
              <p className="text-xs text-[#6b6b66]">
                Enter your account details below.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-[#fecdd3] bg-[#ffe4e6]/75 px-4 py-3 flex items-start gap-2.5 text-[#be123c] text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-medium text-[#111111]">
                  Email
                </label>
                <div className="relative flex items-center h-12 rounded-xl border border-black/[0.1] bg-[#f7f7f5] px-3.5 focus-within:bg-white focus-within:border-[#111111] focus-within:ring-2 focus-within:ring-[#111111]/10 transition-all">
                  <Mail className="w-4 h-4 text-[#111111] mr-3 shrink-0" stroke="#111111" />
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@collaborators.org"
                    required
                    autoComplete="email"
                    className="w-full min-w-0 flex-1 bg-transparent text-sm text-[#111111] placeholder:text-[#9a9a94] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-xs font-medium text-[#111111]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      alert('Please contact your administrator to reset your password.')
                    }
                    className="text-xs font-medium text-[#6b6b66] hover:text-[#111111] transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center h-12 rounded-xl border border-black/[0.1] bg-[#f7f7f5] px-3.5 focus-within:bg-white focus-within:border-[#111111] focus-within:ring-2 focus-within:ring-[#111111]/10 transition-all">
                  <Lock className="w-4 h-4 text-[#111111] mr-3 shrink-0" stroke="#111111" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    autoComplete="current-password"
                    className="w-full min-w-0 flex-1 bg-transparent text-sm text-[#111111] placeholder:text-[#9a9a94] focus:outline-none pr-8"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 text-[#111111] hover:text-[#3f3f46] transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 text-[#111111]" stroke="#111111" />
                    ) : (
                      <Eye className="w-4 h-4 text-[#111111]" stroke="#111111" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#6b6b66] cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#111111]"
                />
                <span>Keep me signed in</span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting || isCheckingSession}
                className="h-12 w-full rounded-full bg-[#111111] hover:bg-[#0f5132] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>{isSubmitting ? 'Signing in…' : 'Sign in'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer (matches LandingPage) */}
      <footer className="shrink-0 w-full px-5 sm:px-8 lg:px-14 py-6 border-t border-black/[0.06] bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#8c8c85]">
          <span>© 2026 Collaborators · SDC, RBCET · RBMI</span>
          {hasScheduledExam && (
            <Link to="/exam-portal" className="font-medium text-[#111111] hover:underline">
              Exam Portal
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
};
