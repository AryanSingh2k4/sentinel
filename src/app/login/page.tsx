'use client';

import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GitPullRequest,
  Loader2,
  Lock,
  Mail,
  ScanSearch,
  ShieldCheck,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/theme-toggle';
import { LoginScene } from '@/components/LoginScene';
import { SentinelMark } from '@/components/SentinelMark';

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <SentinelMark className="h-10 w-10 shrink-0 drop-shadow-[0_6px_16px_rgba(201,100,66,0.4)]" />
      <div className="leading-none">
        <p className="font-serif text-[22px] font-semibold tracking-tight text-foreground">
          Sentinel
        </p>
        <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.24em] text-muted-foreground">
          Security operations
        </p>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

interface FieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  autoComplete?: string;
  icon: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
}

function Field({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  icon,
  trailing,
  disabled,
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
          {icon}
        </span>
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          className="h-12 w-full rounded-[10px] border border-border bg-card pl-11 pr-11 text-[14px] text-foreground shadow-[0_1px_0_rgba(26,25,23,0.02)] transition-colors placeholder:text-muted-foreground/60 hover:border-border/80 focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
        />
        {trailing ? (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>
        ) : null}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError(null);
    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setGoogleLoading(false);
    }
  };

  const handleEmailLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push('/');
      router.refresh();
    }
  };

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSuccessMsg('Password reset link sent. Please check your email.');
      setLoading(false);
    }
  };

  const handleSignUp = async (event: FormEvent) => {
    event.preventDefault();
    if (!email || !password || !confirmPassword || !name) {
      setError('Name, email, and both password fields are required');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSuccessMsg('Registration successful. Please check your email to verify your account.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <section className="relative hidden overflow-hidden bg-secondary lg:flex lg:min-h-screen lg:w-[64%] lg:flex-none lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:w-[70%] xl:px-16">
        <div className="pointer-events-none absolute inset-0 sentinel-dots opacity-60" />
        <div className="pointer-events-none absolute -left-32 top-10 h-[460px] w-[460px] rounded-full bg-primary/10 blur-[110px]" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-[380px] w-[380px] rounded-full bg-success/10 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-[320px] w-[320px] rounded-full bg-info/10 blur-[110px]" />

        <div className="relative z-10 flex items-center justify-between">
          <Brand />
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse-soft" />
            Evidence before claims
          </div>
        </div>

        <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-10 py-10 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="max-w-[520px] animate-fade-up">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              Autonomous security operations
            </p>
            <h1 className="mt-5 font-serif text-[clamp(46px,4.4vw,70px)] font-semibold leading-[0.98] tracking-[-0.03em] text-foreground">
              Security that
              <br />
              closes the <em className="italic text-primary">loop.</em>
            </h1>
            <p className="mt-6 max-w-[440px] text-[15px] leading-7 text-muted-foreground">
              Crawl the surface, triage the noise, prove the finding, and ship the fix —
              without leaving the console.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Evidence before claims',
                  copy: 'Every finding carries a request/response pair or commit proof.',
                },
                {
                  icon: ScanSearch,
                  title: 'Deterministic tools, AI judgment',
                  copy: 'Katana, Nuclei, and TruffleHog discover; the LLM filters.',
                },
                {
                  icon: GitPullRequest,
                  title: 'Patches, not suggestions',
                  copy: 'AST-scoped diffs, sandbox-tested, opened as a pull request.',
                },
              ].map(({ icon: Icon, title, copy }) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-5 text-muted-foreground">{copy}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative hidden h-[520px] w-full xl:block">
            <LoginScene />
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          <span>Authorized testing only</span>
          <span>Sentinel · v2.0</span>
        </div>
      </section>

      <section className="flex min-h-screen w-full flex-col bg-card lg:h-screen lg:w-[36%] lg:flex-none lg:overflow-y-auto lg:border-l lg:border-border xl:w-[30%]">
        <div className="flex items-center justify-between px-6 pt-6 lg:px-9 lg:pt-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden font-mono text-[8.5px] uppercase tracking-[0.18em] text-muted-foreground sm:inline">
              Secure access
            </span>
            <ThemeToggle />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8 lg:px-9">
          <div className="w-full max-w-[360px] animate-fade-up">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              {isResettingPassword ? 'Account recovery' : 'Welcome back'}
            </p>
            <h2 className="mt-3 font-serif text-[36px] font-medium leading-[1.05] tracking-[-0.02em] text-foreground">
              {isResettingPassword
                ? 'Reset your password'
                : isSignUp
                  ? 'Create your account'
                  : 'Sign in to Sentinel'}
            </h2>
            <p className="mt-3 text-[13px] leading-6 text-muted-foreground">
              {isResettingPassword
                ? 'We will email you a secure link to set a new password.'
                : isSignUp
                  ? 'Create an operator account to start your first scan.'
                  : 'Pick up your scans, findings, and verified patches.'}
            </p>

            {!isResettingPassword && (
              <>
                <div className="mt-7 grid grid-cols-2 gap-1 rounded-full border border-border bg-secondary p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignUp(false);
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className={`h-9 rounded-full text-[12px] font-medium transition-all ${
                      !isSignUp
                        ? 'bg-card text-foreground shadow-sm ring-1 ring-border/70'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignUp(true);
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className={`h-9 rounded-full text-[12px] font-medium transition-all ${
                      isSignUp
                        ? 'bg-card text-foreground shadow-sm ring-1 ring-border/70'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Create account
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading || googleLoading}
                  className="mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-border bg-card text-[13px] font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <GoogleMark />
                  )}
                  <span>{googleLoading ? 'Connecting…' : 'Continue with Google'}</span>
                </button>

                <div className="my-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" />
                  <span className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    or with email
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>
              </>
            )}

            <form
              onSubmit={
                isResettingPassword
                  ? handleResetPassword
                  : isSignUp
                    ? handleSignUp
                    : handleEmailLogin
              }
              className="space-y-4"
            >
              {isSignUp && (
                <Field
                  id="name"
                  label="Full name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ada Lovelace"
                  autoComplete="name"
                  icon={<User className="h-4 w-4" />}
                  disabled={loading}
                />
              )}

              <Field
                id="email"
                label="Email address"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                icon={<Mail className="h-4 w-4" />}
                disabled={loading}
              />

              {!isResettingPassword && (
                <div className="space-y-2">
                  <Field
                    id="password"
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    icon={<Lock className="h-4 w-4" />}
                    disabled={loading}
                    trailing={
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                  {isSignUp && (
                    <p className="text-[10.5px] leading-4 text-muted-foreground">
                      Use at least 8 characters.
                    </p>
                  )}
                </div>
              )}

              {isSignUp && !isResettingPassword && (
                <Field
                  id="confirmPassword"
                  label="Confirm password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  icon={<Lock className="h-4 w-4" />}
                  disabled={loading}
                />
              )}

              {error && (
                <div className="flex items-start gap-2.5 rounded-[10px] border border-destructive/20 bg-destructive/10 p-3 text-[12px] leading-5 text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="flex items-start gap-2.5 rounded-[10px] border border-success/20 bg-success/10 p-3 text-[12px] leading-5 text-success">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-[13px] font-semibold text-primary-foreground shadow-[0_12px_30px_-14px_rgba(201,100,66,0.7)] transition-all hover:bg-primary-hover focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing…
                  </>
                ) : (
                  <>
                    {isResettingPassword
                      ? 'Send reset link'
                      : isSignUp
                        ? 'Create account'
                        : 'Sign in'}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between text-[12px]">
              {isResettingPassword ? (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    setIsResettingPassword(false);
                  }}
                  className="text-primary transition-colors hover:underline"
                >
                  ← Back to sign in
                </button>
              ) : isSignUp ? (
                <span className="text-muted-foreground">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setIsSignUp(false);
                    }}
                    className="font-medium text-primary transition-colors hover:underline"
                  >
                    Sign in
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    setIsResettingPassword(true);
                  }}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Forgot password?
                </button>
              )}
            </div>

            <p className="mt-6 flex items-start gap-2 text-[10.5px] leading-5 text-muted-foreground">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Authorized testing only. By continuing you agree to Sentinel&apos;s acceptable-use
              terms.
            </p>
          </div>
        </div>

        <div className="px-6 pb-6 lg:px-9 lg:pb-8">
          <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">
            Protected by Supabase Auth · RLS enabled
          </p>
        </div>
      </section>
    </div>
  );
}
