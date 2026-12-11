'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, TrendingUp } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

export type PayoutStatus = 'held' | 'on_the_way' | 'paid' | 'paid_retried' | 'failed';

export interface Payout {
  id: string;
  date: string;
  booking: string;
  listingTitle: string;
  renterName: string;
  rentalDates: string;
  rental: number;
  commission: number;
  youGet: number;
  status: PayoutStatus;
}

// ── Formatters ────────────────────────────────────────────────────────────────

const naira = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

// ── Status pill ───────────────────────────────────────────────────────────────

const STATUS_PILL: Record<PayoutStatus, { label: string; cls: string }> = {
  held:         { label: 'Held till return', cls: 'text-amber-600 bg-amber-50 border-amber-200' },
  on_the_way:   { label: 'On the way',       cls: 'text-blue-600 bg-blue-50 border-blue-200' },
  paid:         { label: 'Paid',             cls: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  paid_retried: { label: 'Paid · retried',   cls: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  failed:       { label: 'Failed',           cls: 'text-red-600 bg-red-50 border-red-200' },
};

export function StatusPill({ status }: { status: PayoutStatus }) {
  const { label, cls } = STATUS_PILL[status];
  return (
    <span className={`text-xs font-semibold border px-2.5 py-0.5 rounded-full whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

// ── Filter tabs ───────────────────────────────────────────────────────────────

type FilterKey = 'all' | 'paid' | 'on_the_way' | 'held' | 'failed';

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: 'all',        label: 'All' },
  { key: 'paid',       label: 'Paid' },
  { key: 'on_the_way', label: 'On the way' },
  { key: 'held',       label: 'Held' },
  { key: 'failed',     label: 'Failed' },
];

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyPayouts() {
  return (
    <div className="py-16 flex flex-col items-center text-center px-4">
      <div className="h-14 w-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <TrendingUp className="h-6 w-6 text-gray-300" />
      </div>
      <p className="text-sm font-bold text-gray-700">No payouts yet</p>
      <p className="text-xs text-gray-400 mt-1.5 max-w-xs leading-relaxed">
        Payouts from completed bookings will appear here, with a full breakdown of rental amount,
        commission and what landed in your bank.
      </p>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PayoutHistoryPage() {
  const [filter, setFilter] = useState<FilterKey>('all');

  // Replace [] with real fetched payouts when the API is ready
  const payouts: Payout[] = [];

  const visible = payouts.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'paid') return p.status === 'paid' || p.status === 'paid_retried';
    return p.status === filter;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* Back + header */}
      <div>
        <Link href="/dashboard/earnings"
          className="inline-flex items-center gap-1 text-sm text-orange-500 font-semibold hover:underline mb-3">
          <ChevronLeft className="h-4 w-4" /> Back to earnings
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Payout history</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Every payout to your bank, with the booking it came from.
            </p>
          </div>
          <button className="shrink-0 h-10 px-5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors flex items-center gap-2 shadow-sm shadow-orange-200">
            <Download className="h-4 w-4" /> Download statement
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">

        {/* Filter bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-gray-100">
          <div className="flex gap-1.5">
            {FILTER_TABS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`h-8 px-3.5 rounded-full text-sm font-semibold transition-all ${
                  filter === key
                    ? 'bg-orange-500 text-white'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button className="h-8 px-3 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 flex items-center gap-1.5">
            Last 6 months <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {visible.length === 0 ? (
          <EmptyPayouts />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="py-3 px-5 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400 w-20">Date</th>
                  <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">Booking</th>
                  <th className="py-3 px-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-400">Rental</th>
                  <th className="py-3 px-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-400">Commission</th>
                  <th className="py-3 px-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-400">You get</th>
                  <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">Status</th>
                  <th className="py-3 px-3"></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr
                    key={p.id}
                    className={`border-b border-gray-100 hover:bg-gray-50/50 transition-colors ${
                      p.status === 'held' ? 'bg-orange-50/30' : ''
                    }`}
                  >
                    <td className="py-4 px-5 text-sm text-gray-500 whitespace-nowrap">{p.date}</td>
                    <td className="py-4 px-3">
                      <p className="text-sm font-semibold text-gray-900">
                        {p.listingTitle} · <span className="text-gray-500 font-normal">{p.booking}</span>
                      </p>
                      <p className="text-xs text-gray-400">{p.renterName} · {p.rentalDates}</p>
                    </td>
                    <td className="py-4 px-3 text-sm text-gray-900 font-semibold text-right whitespace-nowrap">
                      {naira(p.rental)}
                    </td>
                    <td className="py-4 px-3 text-sm text-red-500 font-semibold text-right whitespace-nowrap">
                      −{naira(p.commission)}
                    </td>
                    <td className="py-4 px-3 text-sm font-bold text-gray-900 text-right whitespace-nowrap">
                      {naira(p.youGet)}
                    </td>
                    <td className="py-4 px-3">
                      <StatusPill status={p.status} />
                    </td>
                    <td className="py-4 px-3 text-right">
                      <Link
                        href={`/dashboard/earnings/payouts/${p.booking.replace('#', '')}`}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label="View payout detail"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
