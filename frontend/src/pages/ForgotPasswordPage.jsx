import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/common/Button';

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      setSubmitting(true);
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to send reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-[#1a1a1a] via-[#121212] to-black p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121212] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Link to="/">
            <BrandLogo />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold text-white">Reset your password</h1>
          <p className="mt-1.5 text-xs text-[#B3B3B3]">
            Enter your email address and we&apos;ll send you a link to reset your password.
          </p>
        </div>

        {sent ? (
          <div className="mt-6 space-y-4 rounded-xl border border-[#1DB954]/30 bg-[#1DB954]/10 p-4 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[#1DB954]" />
            <p className="text-sm font-semibold text-white">Reset instructions sent</p>
            <p className="text-xs text-[#B3B3B3]">
              Check <span className="text-white">{email}</span> for your password reset link.
            </p>
            <Link
              to={`/reset-password?email=${encodeURIComponent(email)}`}
              className="inline-block text-xs font-semibold text-[#1DB954] underline"
            >
              Continue to Reset Password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-white">
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#181818] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Sending link...' : 'Send Reset Link'}
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3B3B3] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Log in</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
