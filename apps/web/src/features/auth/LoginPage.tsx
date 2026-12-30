import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Mail,
  Lock,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { BrandMark } from '@/components/shared/BrandMark';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, checkSession } = useAuthStore();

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
    <div className="min-h-dvh w-full bg-[#f2f2f0] text-[#111111] antialiased grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Modern Clean Sign-In Surface */}
      <section className="lg:col-span-6 bg-white flex flex-col justify-between px-6 sm:px-10 lg:px-14 xl:px-20 py-6 lg:py-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex">
            <BrandMark size="sm" subtitle="SDC · RBCET" />
          </Link>
          <Link
            to="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#f7f7f5] px-4 text-xs font-medium text-[#111111] hover:bg-[#e8e8e4] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>

        {/* Form Block */}
        <div className="w-full max-w-[400px] mx-auto my-10 lg:my-0 space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-[34px] font-medium tracking-[-0.035em] text-[#111111] leading-tight">
              Sign in
            </h1>
            <p className="text-sm text-[#6b6b66]">
              Enter your email and password to continue.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl border border-[#fecdd3] bg-[#ffe4e6]/75 px-4 py-3 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#be123c] shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-[#be123c] leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-medium text-[#111111] pl-1">
                Email
              </label>
              <div className="relative flex items-center h-12 rounded-full border border-black/[0.08] bg-[#f7f7f5] px-4 focus-within:bg-white focus-within:border-[#111111] focus-within:ring-2 focus-within:ring-[#111111]/10 transition-all">
                <Mail className="w-4 h-4 text-[#8c8c85] mr-3 shrink-0" />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@collaborators.org"
                  required
                  autoComplete="email"
                  className="w-full bg-transparent text-sm text-[#111111] placeholder:text-[#9a9a94] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <label htmlFor="password" className="block text-xs font-medium text-[#111111]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    alert('Please contact your SDC administrator to reset your password.')
                  }
                  className="text-xs font-medium text-[#6b6b66] hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative flex items-center h-12 rounded-full border border-black/[0.08] bg-[#f7f7f5] px-4 focus-within:bg-white focus-within:border-[#111111] focus-within:ring-2 focus-within:ring-[#111111]/10 transition-all">
                <Lock className="w-4 h-4 text-[#8c8c85] mr-3 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  className="w-full bg-transparent text-sm text-[#111111] placeholder:text-[#9a9a94] focus:outline-none pr-8"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-4 text-[#8c8c85] hover:text-[#111111] transition-colors focus:outline-none cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#6b6b66] cursor-pointer select-none px-1 pt-0.5">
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
              className="mt-1 h-12 w-full rounded-full bg-[#111111] hover:bg-[#27272a] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_8px_22px_-8px_rgba(17,17,17,0.45)]"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Bottom Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b6b66] pt-4 border-t border-black/[0.06]">
          <span>© 2026 Collaborators</span>
          <Link to="/exam-portal" className="font-medium text-[#111111] hover:underline">
            Exam Portal →
          </Link>
        </div>
      </section>

      {/* Right: Framed Full-Bleed Visual with Normal Caption */}
      <aside className="hidden lg:block lg:col-span-6 p-3.5 bg-[#f2f2f0]">
        <div className="relative h-full w-full rounded-[28px] overflow-hidden bg-[#111111] shadow-[0_20px_50px_-24px_rgba(17,17,17,0.3)]">
          <img
            src="/login-visual.jpg"
            alt="Software Development Cell workspace"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-9 left-9 right-9 text-white space-y-1.5">
            <h2 className="text-3xl font-medium tracking-[-0.025em]">
              Welcome back
            </h2>
            <p className="text-sm text-white/80 max-w-sm">
              Sign in to view your teams, tasks, and updates.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
};
