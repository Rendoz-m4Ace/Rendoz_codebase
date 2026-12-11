'use client';

import Link from 'next/link';
import { ChevronLeft, Download, Info, AlertCircle, TrendingUp } from 'lucide-react';
import { type Payout, StatusPill } from '../page';

// ── Formatters ────────────────────────────────────────────────────────────────

const naira = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

// ── Avatar ────────────────────────────────────────────────────────────────────

function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(n => n[0]?.toUpperCase() ?? '').join('');
  const colors = [
    'bg-orange-500', 'bg-blue-600', 'bg-emerald-600',
    'bg-violet-600', 'bg-rose-500', 'bg-teal-600',
  ];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`h-10 w-10 rounded-full ${color} flex items-center justify-center font-bold text-white text-sm shrink-0 select-none`}>
      {initials}
    </div>
  );
}

// ── Empty / not-found state ───────────────────────────────────────────────────

function PayoutNotFound() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <Link href="/dashboard/earnings/payouts"
          className="inline-flex items-center gap-1 text-sm text-orange-500 font-semibold hover:underline mb-3">
          <ChevronLeft className="h-4 w-4" /> Back to payout history
        </Link>
        <h1 className="text-2xl font-extrabold text-gray-900">Payout detail</h1>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 py-20 flex flex-col items-center text-center px-4">
        <div className="h-14 w-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
          <TrendingUp className="h-6 w-6 text-gray-300" />
        </div>
        <p className="text-sm font-bold text-gray-700">Payout not found</p>
        <p className="text-xs text-gray-400 mt-1.5 max-w-xs leading-relaxed">
          This payout may not exist yet or the booking is still in progress.
        </p>
        <Link href="/dashboard/earnings/payouts"
          className="mt-5 inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50">
          View all payouts
        </Link>
      </div>
    </div>
  );
}

// ── Detail view ───────────────────────────────────────────────────────────────

interface PayoutDetailData {
  payout: Payout;
  arrivedAt: string;
  bankAccount: string;
  accountName: string;
  transferRef: string;
  days: number;
  dailyRate: number;
  deliveryFee: number;
  deposit: number;
  renterRating: number;
  timeline: { label: string; date: string }[];
}

function PayoutDetailView({ data }: { data: PayoutDetailData }) {
  const { payout, arrivedAt, bankAccount, accountName, transferRef,
          days, dailyRate, deliveryFee, deposit, renterRating, timeline } = data;
  const rental = days * dailyRate;

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* Back nav + header */}
      <div>
        <Link href="/dashboard/earnings/payouts"
          className="inline-flex items-center gap-1 text-sm text-orange-500 font-semibold hover:underline mb-3">
          <ChevronLeft className="h-4 w-4" /> Back to payout history
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Payout · #{payout.booking.replace('#', '')}</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {payout.listingTitle} · rented by {payout.renterName} · {payout.rentalDates}
            </p>
          </div>
          <button className="shrink-0 h-10 px-5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors flex items-center gap-2 shadow-sm shadow-orange-200">
            <Download className="h-4 w-4" /> Download payout receipt
          </button>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="flex gap-5 items-start">

        {/* Left: breakdown + timeline */}
        <div className="flex-1 min-w-0 space-y-5">

          {/* Breakdown card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            {/* Amount hero */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">You received</p>
                <p className="text-3xl font-extrabold text-gray-900">{naira(payout.youGet)}</p>
                <p className="text-xs text-gray-400 mt-1">
                  Arrived in {bankAccount} · {arrivedAt}
                </p>
              </div>
              <StatusPill status={payout.status} />
            </div>

            {/* Line items */}
            <div className="space-y-2.5 pt-2 border-t border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Rental · {days} days × {naira(dailyRate)}</span>
                <span className="font-semibold text-gray-900">{naira(rental)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Delivery</span>
                <span className="font-semibold text-gray-900">
                  {deliveryFee === 0 ? '₦0 · renter picked up' : naira(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Rendoz commission (10%)</span>
                <span className="font-bold text-red-500">−{naira(payout.commission)}</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-gray-100">
                <span className="font-bold text-gray-900">You received</span>
                <span className="font-extrabold text-gray-900">{naira(payout.youGet)}</span>
              </div>
            </div>

            {/* Deposit note */}
            <div className="flex items-start gap-2.5 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
              <Info className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
              <p className="text-xs text-gray-600 leading-relaxed">
                {payout.renterName.split(' ')[0]}&apos;s {naira(deposit)} deposit isn&apos;t part of your payout.
                It went back to {payout.renterName.split(' ')[0]} after you confirmed a good return.
              </p>
            </div>

            {/* Transfer refs */}
            <div className="space-y-1.5 pt-2 border-t border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Paystack transfer</span>
                <span className="font-semibold text-gray-700 font-mono">{transferRef}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Account name</span>
                <span className="font-semibold text-gray-700 uppercase">{accountName}</span>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-extrabold text-gray-900 mb-5">How this payout happened</h2>
            <div className="space-y-0">
              {timeline.map((step, i) => (
                <div key={step.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                      <div className="h-2 w-2 rounded-full bg-white" />
                    </div>
                    {i < timeline.length - 1 && (
                      <div className="w-px flex-1 bg-gray-200 my-1" />
                    )}
                  </div>
                  <div className={i < timeline.length - 1 ? 'pb-5' : ''}>
                    <p className="text-sm font-semibold text-gray-900 leading-snug">{step.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{step.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="hidden lg:block w-64 shrink-0 space-y-3">
          {/* Renter card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Renter</p>
            <div className="flex items-center gap-3 mb-4">
              <Avatar name={payout.renterName} />
              <div>
                <p className="text-sm font-bold text-gray-900">{payout.renterName}</p>
                <p className="text-xs text-gray-400">
                  Verified renter · you rated {'★'.repeat(renterRating)}
                </p>
              </div>
            </div>
            <Link href="/dashboard/bookings"
              className="w-full h-9 flex items-center justify-center rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              View booking
            </Link>
          </div>

          {/* Problem card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <div className="flex items-start gap-2 mb-2">
              <AlertCircle className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-gray-900">Payout looks wrong?</p>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-3">
              Wrong amount or money not in your account after 2 working days?
              We&apos;ll trace it with Paystack.
            </p>
            <button className="text-sm font-bold text-red-500 hover:underline underline-offset-2">
              Report a payout problem
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PayoutDetailPage() {
  // Replace null with a real fetch using params.id when the API exists.
  // The page renders the not-found state when data is null.
  const data: PayoutDetailData | null = null;

  if (!data) return <PayoutNotFound />;
  return <PayoutDetailView data={data} />;
}
