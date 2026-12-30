import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { BrandMark } from '@/components/shared/BrandMark';
import { usePublicPortalStatus } from '@/features/landing/hooks/usePublicRecruitment';

const inputCls =
  'h-11 w-full rounded-xl border border-black/[0.08] bg-[#f7f7f5] px-3.5 text-sm text-[#111111] placeholder:text-[#9a9a94] focus:bg-white focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-all';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, checkSession } = useAuthStore();
  const { data: portalStatus } = usePublicPortalStatus();
  const hasScheduledExam = Boolean(portalStatus?.hasScheduledExam);

  const [email, setEmail] = useState('');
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
      {/* Frosted Top Navbar (matches LandingPage) */}
      <header className="shrink-0 w-full bg-[#fbfbf9]/85 backdrop-blur-md border-b border-black/[0.05]">
        <div className="w-full px-5 sm:px-8 lg:px-14 h-16 flex items-center justify-between gap-4">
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

      {/* Editorial 2-Column Main (matches LandingPage Hero + Apply Form) */}
      <main className="flex-1 w-full px-5 sm:px-8 lg:px-14 py-12 sm:py-16 flex items-center">
        <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left: Clean Heading & Unit Info */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-[0.04em] text-[#0f5132]">
                Software Development Cell · RBCET
              </p>
              <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] leading-[1.05] text-[#111111]">
                Welcome back
              </h1>
              <p className="text-base text-[#6b6b66] leading-relaxed max-w-md">
                Sign in with your email and password to view your teams, tasks, and updates.
              </p>
            </div>

            <div className="hidden lg:grid grid-cols-2 gap-6 pt-6 border-t border-black/[0.08] max-w-md">
              <div className="space-y-0.5">
                <p className="text-xs text-[#8c8c85]">Institution</p>
                <p className="text-sm font-medium text-[#111111]">RBCET · RBMI Group</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-[#8c8c85]">Society</p>
                <p className="text-sm font-medium text-[#111111]">Nucleus Cell</p>
              </div>
            </div>
          </div>

          {/* Right: Crisp White Rounded Form Card (matches LandingPage Apply Card) */}
          <div className="lg:col-span-6">
            <div className="w-full max-w-md lg:ml-auto rounded-[28px] border border-black/[0.06] bg-white p-7 sm:p-8 shadow-[0_18px_50px_-24px_rgba(17,17,17,0.12)] space-y-5">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#111111]">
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
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@collaborators.org"
                    required
                    autoComplete="email"
                    className={inputCls}
                  />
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
                      className="text-xs text-[#6b6b66] hover:text-[#111111] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                      autoComplete="current-password"
                      className={`${inputCls} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b6b66] hover:text-[#111111] transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#6b6b66] cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#111111]"
                  />
                  <span>Keep me signed in</span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting || isCheckingSession}
                  className="h-11 w-full rounded-full bg-[#111111] hover:bg-[#27272a] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>{isSubmitting ? 'Signing in…' : 'Sign in'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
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
