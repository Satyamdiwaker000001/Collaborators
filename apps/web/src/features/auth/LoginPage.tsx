import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { CollaboratorsLogo } from '@/features/assessments/exam-portal/components/CollaboratorsLogo';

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
      setError('Please enter both your work email and password.');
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
        'Invalid work email or password. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#faf9f6] text-[#1a1a1a] antialiased selection:bg-[#0b2545] selection:text-white flex flex-col">
      {/* Utility Affiliation Bar */}
      <div className="w-full bg-[#08192e] text-white border-b border-white/10 shrink-0">
        <div className="flex h-9 w-full items-center justify-between px-6 sm:px-10 text-[11px] tracking-[0.02em]">
          <div className="flex items-center gap-2 text-slate-200 truncate">
            <span className="font-semibold text-white">RBMI Group</span>
            <span className="text-white/35">/</span>
            <span className="hidden sm:inline">RBCET</span>
            <span className="hidden sm:inline text-white/35">/</span>
            <span className="hidden md:inline">Nucleus Cell</span>
            <span className="hidden md:inline text-white/35">/</span>
            <span className="text-[#e2c28c] font-medium">Software Development Cell</span>
          </div>
          <Link
            to="/exam-portal"
            className="text-slate-200 hover:text-[#e2c28c] transition-colors shrink-0"
          >
            Exam Portal
          </Link>
        </div>
      </div>

      {/* Main Split Institutional Layout */}
      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12">
        {/* Left Photographic Institutional Panel */}
        <section className="relative hidden lg:flex lg:col-span-6 flex-col justify-between bg-[#0b2545] text-white overflow-hidden">
          <img
            src="/images/sdc-hero-lab.jpg"
            alt="Software Development Cell research lab"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#08192e]/95 via-[#08192e]/68 to-[#08192e]/50"
          />

          {/* Institutional Logo Mark */}
          <div className="relative z-10 p-10 xl:p-14">
            <Link to="/" className="inline-flex">
              <CollaboratorsLogo theme="dark" subtitle="Software Development Cell" />
            </Link>
          </div>

          {/* Editorial Copy & Lineage */}
          <div className="relative z-10 p-10 xl:p-14 space-y-6">
            <div className="space-y-4 max-w-lg">
              <p className="border-l-2 border-[#c8a45e] pl-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#e2c28c]">
                Authorized Member Access
              </p>
              <h1 className="font-display text-4xl xl:text-[46px] font-normal leading-[1.06] tracking-[-0.025em] text-white">
                Great work happens when squads move with discipline.
              </h1>
              <p className="text-[14px] leading-[1.65] text-slate-200 max-w-[46ch]">
                Sign in with your institutional credentials to access assigned team projects,
                encrypted documents, and the shared progress tracker.
              </p>
            </div>

            <div className="border-t border-white/20 pt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-300">
              <span>RBMI Group</span>
              <span>RBCET</span>
              <span>Nucleus Cell</span>
              <span>SDC</span>
            </div>
          </div>
        </section>

        {/* Right Sign-In Column */}
        <section className="lg:col-span-6 flex flex-col justify-between bg-[#faf9f6]">
          {/* Mobile Brand Header & Back Link */}
          <div className="flex items-center justify-between px-6 sm:px-10 lg:px-14 pt-6">
            <Link to="/" className="inline-flex lg:hidden">
              <CollaboratorsLogo compact theme="light" subtitle="SDC · RBCET" />
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#5c5a55] hover:text-[#0b2545] transition-colors lg:ml-auto"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Portal
            </Link>
          </div>

          {/* Auth Form Container */}
          <div className="flex-1 flex items-center justify-center px-6 sm:px-10 lg:px-14 py-10">
            <div className="w-full max-w-[440px] border border-[#d6d3cc] bg-white p-8 sm:p-10 space-y-6">
              {/* Form Brand Heading */}
              <div className="space-y-2 border-b border-[#eceae4] pb-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center bg-[#0b2545] text-[#e2c28c] font-display text-base font-semibold">
                    C
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a7b4f]">
                    Member Portal · Sign In
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-[34px] font-normal tracking-[-0.02em] text-[#0b2545] pt-1">
                  Welcome back.
                </h2>
                <p className="text-[13px] text-[#5c5a55]">
                  Enter your verified institutional email and password.
                </p>
              </div>

              {/* Error Banner */}
              {error && (
                <div className="border border-rose-300 bg-rose-50 p-3 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <p className="text-[12px] font-medium text-rose-800 leading-snug">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3d3b37]"
                  >
                    Work Email
                  </label>
                  <div className="relative flex items-center h-12 border border-[#d6d3cc] bg-[#faf9f6] px-3.5 focus-within:border-[#0b2545] focus-within:bg-white transition-colors">
                    <Mail className="w-4 h-4 text-[#5c5a55] mr-3 shrink-0" />
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@collaborators.org"
                      required
                      autoComplete="email"
                      className="w-full bg-transparent text-[14px] text-[#0b2545] placeholder:text-[#8c8982] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3d3b37]"
                  >
                    Password
                  </label>
                  <div className="relative flex items-center h-12 border border-[#d6d3cc] bg-[#faf9f6] px-3.5 focus-within:border-[#0b2545] focus-within:bg-white transition-colors">
                    <Lock className="w-4 h-4 text-[#5c5a55] mr-3 shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                      className="w-full bg-transparent text-[14px] text-[#0b2545] placeholder:text-[#8c8982] focus:outline-none pr-8"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-[#5c5a55] hover:text-[#0b2545] focus:outline-none cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[12px] pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 accent-[#0b2545] border-[#d6d3cc]"
                    />
                    <span className="text-[#4a4843] font-medium">Keep me signed in</span>
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      alert('Please contact your administrator to reset credentials.');
                    }}
                    className="font-semibold text-[#0b2545] hover:text-[#9a7b4f] transition-colors"
                  >
                    Forgot password?
                  </a>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isCheckingSession}
                  className="mt-2 h-12 w-full bg-[#0b2545] hover:bg-[#133863] text-white text-[12px] font-semibold uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Signing in…</span>
                    </>
                  ) : (
                    <>
                      <span>Sign in to workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="border-t border-[#eceae4] pt-4 text-[12px] text-[#5c5a55] flex items-center justify-between">
                <span>Taking an assessment?</span>
                <Link
                  to="/exam-portal"
                  className="font-semibold text-[#0b2545] hover:text-[#9a7b4f] transition-colors"
                >
                  Open Exam Portal →
                </Link>
              </div>
            </div>
          </div>

          {/* Minimal Institutional Footer */}
          <footer className="px-6 sm:px-10 lg:px-14 pb-6 text-center lg:text-left font-mono text-[10px] uppercase tracking-[0.1em] text-[#7c7972]">
            © 2026 Collaborators · Software Development Cell · RBCET
          </footer>
        </section>
      </main>
    </div>
  );
};
