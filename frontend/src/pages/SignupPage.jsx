import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/common/Button';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-white/10' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-400' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-emerald-400' };
  return { score: 4, label: 'Strong', color: 'bg-[#1DB954]' };
}

export function SignupPage() {
  const navigate = useNavigate();
  const { signUp, signInWithGoogle, isAuthenticated } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms and Conditions to create an account.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await signUp({ name, email, password });
      if (res?.needsConfirmation) {
        setInfo('Account created! Please check your email to confirm your address before logging in.');
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    try {
      await signInWithGoogle();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Google sign-up failed.');
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-[#1a1a1a] via-[#121212] to-black p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121212] p-6 shadow-2xl sm:p-8"
      >
        <div className="flex flex-col items-center text-center">
          <Link to="/login">
            <BrandLogo />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold text-white">Sign up to start listening</h1>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-white/20 bg-transparent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/5 cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-2H12z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-[#B3B3B3]">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg border border-[#1DB954]/30 bg-[#1DB954]/10 px-3 py-2 text-xs text-[#1DB954]">
              {info}
            </div>
          )}

          <div>
            <label htmlFor="signup-name" className="block text-xs font-semibold text-white">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#181818] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-semibold text-white">
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#181818] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-semibold text-white">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-white/15 bg-[#181818] py-2.5 pr-10 pl-3.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password && (
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1 rounded-full transition-colors ${
                        strength.score >= lvl ? strength.color : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#B3B3B3]">
                  Password strength: <span className="font-semibold text-white">{strength.label}</span>
                </p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-semibold text-white">
              Confirm Password
            </label>
            <input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#181818] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2 pt-1 text-xs text-[#B3B3B3]">
            <input
              id="signup-terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1DB954]"
            />
            <span>I accept the MUSICLY Terms and Conditions and Privacy Policy.</span>
          </label>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#B3B3B3]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-white underline hover:text-[#1DB954]">
            Log in here
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
