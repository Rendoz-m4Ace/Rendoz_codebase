'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import AuthShell from '@/component/auth/AuthShell';
import PrimaryButton from '@/component/auth/PrimaryButton';
import GoogleButton from '@/component/auth/GoogleButton';
import { SIGNUP_STORAGE_KEY, type SignupDraft } from '@/component/auth/signupDraft';
import { useAuth } from '@/context/AuthContext';
import { getDashboardPath } from '@/lib/account-routes';
import { authApi } from '@/lib/api-client';
import { isValidEmail, isValidNgPhone, toLocalNgPhone } from '@/lib/validation';
import { mockGoogleAuth } from '@/lib/mock-auth';

function getSafeReturnTo(): string | null {
  if (typeof window === 'undefined') return null;
  const returnTo = new URLSearchParams(window.location.search).get('returnTo');
  return returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : null;
}

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const { user, setSessionUser, status } = useAuth();

  useEffect(() => {
    try {
      const resetNotice = sessionStorage.getItem('rendoz:password-reset-notice');
      if (resetNotice) {
        setNotice(resetNotice === 'sent'
          ? 'Your password was reset successfully. A confirmation email was sent.'
          : 'Your password was reset successfully, but we could not send a confirmation email.');
        sessionStorage.removeItem('rendoz:password-reset-notice');
      }
    } catch { /* session storage unavailable */ }
  }, []);

  useEffect(() => {
    if (status !== 'authenticated' || !user) return;
    // Preserve returnTo for renters; owners always land in their dashboard.
    const returnTo = getSafeReturnTo();
    router.replace(user.role === 'owner' ? getDashboardPath(user.role) : returnTo ?? getDashboardPath(user.role));
  }, [status, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const isPhone = !email.includes('@');
    if (isPhone ? !isValidNgPhone(email) : !isValidEmail(email)) {
      return setError('Please enter a valid email address or phone number.');
    }
    if (!password) return setError('Please enter your password.');
    setLoading(true);
    const result = await authApi.login(isPhone ? toLocalNgPhone(email) : email.trim(), password);
    setLoading(false);
    if (!result.ok) return setError(result.error);

    const apiUser = result.data.user;
    if (!apiUser.is_email_verified) {
      // Signed in but unverified: finish verification on the sign-up page.
      // Carry returnTo through so the user lands in the right place after verifying.
      const [firstName = '', ...rest] = apiUser.full_name.split(' ');
      const resend = await authApi.resendEmailOtp(apiUser.email);
      const draft: SignupDraft = {
        step: 'email-otp',
        role: apiUser.role.includes('owner') ? 'owner' : 'renter',
        firstName,
        lastName: rest.join(' '),
        email: apiUser.email,
        phone: apiUser.phone,
        codeEmailed: resend.ok,
      };
      sessionStorage.setItem(SIGNUP_STORAGE_KEY, JSON.stringify(draft));
      const returnTo = getSafeReturnTo();
      const signupHref = returnTo ? `/signup?returnTo=${encodeURIComponent(returnTo)}` : '/signup';
      router.push(signupHref);
      return;
    }
    setSessionUser(apiUser);
  };

  const handleGoogle = async () => {
    setError('');
    const result = await mockGoogleAuth();
    setError(result.message);
  };

  return (
    <AuthShell>
      <p className="text-sm font-semibold tracking-wide text-blue-600 mb-3">WELCOME BACK</p>
      <h1 className="text-3xl font-extrabold text-gray-900">Sign in</h1>
      <p className="text-sm text-gray-500 mt-1 mb-6">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-blue-600 font-semibold hover:underline">
          Create one free
        </Link>
      </p>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 mb-5">
          {notice}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700">
          Email or phone number
          <span className="relative font-normal">
            <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@gmail.com"
              className="w-full min-h-12 pl-10 pr-4 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700">
          Password
          <span className="relative font-normal">
            <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full min-h-12 pl-10 pr-11 border border-orange-400 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-gray-400"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </label>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-sm text-blue-600 font-semibold min-h-11 inline-flex items-center">
            Forgot password?
          </Link>
        </div>
        <PrimaryButton loading={loading}>
          Sign In <ArrowRight size={16} />
        </PrimaryButton>
        <GoogleButton onClick={handleGoogle} disabled={loading} />
      </form>
    </AuthShell>
  );
}
