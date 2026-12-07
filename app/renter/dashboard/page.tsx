'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BadgeCheck, Compass, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getDashboardPath } from '@/lib/account-routes';
import RendozLogo from '@/component/brand/RendozLogo';

export default function RenterDashboardPage() {
  const { user, status, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/signin');
    else if (status === 'authenticated' && user?.role === 'owner') router.replace(getDashboardPath('owner'));
  }, [status, user, router]);

  if (status !== 'authenticated' || !user || user.role !== 'renter') {
    return <main className="min-h-screen bg-[#EEEEF8] grid place-items-center"><div className="h-8 w-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" aria-label="Loading dashboard" /></main>;
  }

  const firstName = user.name.trim().split(/\s+/)[0] || 'there';

  return (
    <main className="min-h-screen bg-[#EEEEF8]">
      <header className="bg-[#0B1220] text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" aria-label="Rendoz home"><RendozLogo variant="on-dark" /></Link>
          <div className="flex items-center gap-3"><span className="hidden sm:block text-sm text-white/70">Renter account</span>
            <button type="button" onClick={async () => { await logout(); router.replace('/'); }} className="min-h-10 px-4 rounded-full border border-white/20 text-sm font-semibold hover:bg-white/10">Log out</button>
          </div>
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <p className="text-sm font-semibold text-orange-600">RENTER DASHBOARD</p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-gray-900">Welcome, {firstName}</h1>
        <p className="mt-2 text-sm text-gray-500">Your Rendoz account is ready. Find something useful to rent.</p>
        <section className="mt-8 grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl bg-white border border-gray-200 p-6 sm:p-8">
            <div className="h-11 w-11 rounded-xl bg-orange-50 flex items-center justify-center"><Compass className="h-5 w-5 text-orange-600" /></div>
            <h2 className="mt-5 text-lg font-bold text-gray-900">Explore items near you</h2>
            <p className="mt-1 text-sm text-gray-500">Browse available items and find what you need.</p>
            <Link href="/" className="mt-5 inline-flex items-center gap-2 min-h-11 px-5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold">Browse items <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="rounded-2xl bg-white border border-gray-200 p-6 sm:p-8">
            <h2 className="text-base font-bold text-gray-900">Account details</h2>
            <div className="mt-5 flex items-center gap-3"><div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center"><Mail className="h-4 w-4 text-blue-600" /></div><div className="min-w-0"><p className="text-xs text-gray-400">Email</p><p className="text-sm font-semibold text-gray-800 truncate">{user.email}</p></div></div>
            <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700"><BadgeCheck className="h-4 w-4" /> Email verified</div>
          </div>
        </section>
      </div>
    </main>
  );
}
