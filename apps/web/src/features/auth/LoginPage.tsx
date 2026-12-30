import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from './authStore';
import { apiClient } from '@/services/api/client';
import { BrandMark } from '@/components/shared/BrandMark';

const HIGHLIGHTS = [
  {
    index: '01',
    title: 'Recruitment & assessments',
    detail: 'Screen applications, schedule passkey exams, and onboard selected members.',
  },
  {
    index: '02',
    title: 'Mentor-verified progress',
    detail: 'Team leads assign tasks, developers submit PR links, mentors verify work.',
  },
  {
    index: '03',
    title: 'Protected documentation',
    detail: 'Project specs stay scoped to assigned squads with formatted PDF downloads.',
  },
] as const;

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
    <div className="min-h-dvh w-full bg-white text-[#111111] antialiased grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Direct Full-Height Sign-In Surface */}
      <section className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-10 lg:px-14 xl:px-20 py-6 lg:py-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex">
            <BrandMark size="sm" subtitle="SDC · RBCET" />
          </Link>
          <Link
            to="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-[#f2f2f0] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>

        {/* Centered Form Column */}
        <div className="w-full max-w-[380px] mx-auto my-10 lg:my-0 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-normal tracking-[-0.035em] text-[#111111]">
              Sign in
            </h1>
            <p className="text-sm text-[#6b6b66]">
              Access your Collaborators workspace with your institutional account.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#fecdd3] bg-[#ffe4e6]/70 px-3.5 py-2.5 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#be123c] shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-[#be123c] leading-snug">{error}</p>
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
                className="h-11 w-full rounded-xl border border-black/[0.12] bg-[#f7f7f5] px-3.5 text-sm text-[#111111] placeholder:text-[#8c8c85] focus:bg-white focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-all"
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
                  className="h-11 w-full rounded-xl border border-black/[0.12] bg-[#f7f7f5] pl-3.5 pr-10 text-sm text-[#111111] placeholder:text-[#8c8c85] focus:bg-white focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b6b66] hover:text-[#111111] transition-colors focus:outline-none cursor-pointer"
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
              className="h-11 w-full rounded-full bg-[#111111] hover:bg-[#27272a] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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

        {/* Bottom Footer Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b6b66] pt-4 border-t border-black/[0.06]">
          <span>© 2026 Collaborators</span>
          <Link to="/exam-portal" className="font-medium text-[#111111] hover:underline">
            Candidate Exam Portal →
          </Link>
        </div>
      </section>

      {/* Right: Edge-to-Edge Matte Monochrome Editorial Panel */}
      <aside
        className="hidden lg:flex lg:col-span-6 relative bg-[#111111] text-white flex-col justify-between px-12 xl:px-16 py-10 overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      >
        <div className="flex items-center justify-between text-xs text-white/55 font-mono">
          <span>COLLABORATORS</span>
          <span>SDC · RBCET</span>
        </div>

        <div className="max-w-lg space-y-10">
          <h2 className="text-3xl xl:text-[40px] font-normal tracking-[-0.03em] leading-[1.12] text-white">
            One workspace for squads, reviews, and recruitment.
          </h2>

          <div className="divide-y divide-white/10 border-t border-b border-white/10">
            {HIGHLIGHTS.map((item) => (
              <div key={item.index} className="py-5 flex items-start gap-5">
                <span className="font-mono text-xs text-white/40 pt-1">{item.index}</span>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs text-white/60 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-white/45">
          <span>RBMI Group of Institutions</span>
          <span>Nucleus Cell</span>
        </div>
      </aside>
    </div>
  );
};
