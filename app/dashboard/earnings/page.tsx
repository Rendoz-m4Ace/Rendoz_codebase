'use client';

import Link from 'next/link';
import { Download, Building2, TrendingUp } from 'lucide-react';

// ── Formatters ────────────────────────────────────────────────────────────────

const naira = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

// ── Stat cards config (labels + colours only — values come from real data) ────

const STAT_CARDS = [
  { label: 'Total earned',     sub: 'All time, after Rendoz commission',         color: 'text-gray-900',    value: 0 },
  { label: 'Available payout', sub: 'Ready to send to your bank account',         color: 'text-emerald-500', value: 0 },
  { label: 'Pending payout',   sub: 'Held until rental is confirmed returned',    color: 'text-orange-500',  value: 0 },
  { label: 'Paid out',         sub: 'Total transferred to your bank',             color: 'text-gray-900',    value: 0 },
];

// ── Empty bar chart placeholder ───────────────────────────────────────────────

function BarChartEmpty() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">Monthly earnings</h2>
          <p className="text-xs text-gray-400 mt-0.5">Last 6 months · after commission</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-gray-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-500 inline-block" />Paid
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-200 inline-block" />Pending
          </span>
        </div>
      </div>

      {/* Empty bar placeholders */}
      <div className="flex items-end justify-between gap-2 h-52">
        {months.map((month) => (
          <div key={month} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-bold text-gray-200">₦0</span>
            <div className="w-full rounded-t-lg bg-gray-100 animate-pulse" style={{ height: '24px' }} />
            <span className="text-xs text-gray-400">{month}</span>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-gray-400 mt-4">
        Earnings will appear here once you have completed bookings.
      </p>
    </div>
  );
}

// ── Empty "On the way" sidebar ────────────────────────────────────────────────

function EarningsSidebar() {
  return (
    <div className="space-y-3">
      {/* On the way */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-extrabold text-gray-900">On the way</h3>
          <Link href="/dashboard/earnings/payouts"
            className="text-xs font-semibold text-orange-500 hover:underline">
            See all payouts
          </Link>
        </div>
        <div className="flex flex-col items-center text-center py-4">
          <TrendingUp className="h-7 w-7 text-gray-200 mb-2" />
          <p className="text-xs text-gray-400 leading-relaxed">
            Payouts in transit will appear here once you have confirmed returns.
          </p>
        </div>
      </div>

      {/* Paid to */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-gray-900">Paid to</h3>
          <button className="text-xs font-semibold text-orange-500 hover:underline">
            Add account
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5 text-gray-300" />
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            No payout account added yet. Add a bank account to receive earnings.
          </p>
        </div>
        <p className="text-xs text-gray-400 mt-3 leading-relaxed">
          Payouts go out automatically within 24 hours of a confirmed return.
          Rendoz keeps 10% of the rental price.
        </p>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DashboardEarningsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Earnings</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            What you&apos;ve earned, what&apos;s on the way, and when it lands.
          </p>
        </div>
        <button className="shrink-0 h-10 px-5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors flex items-center gap-2 shadow-sm shadow-orange-200">
          <Download className="h-4 w-4" /> Download statement
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STAT_CARDS.map(({ label, value, sub, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-200 p-4">
            <p className="text-xs text-gray-400 mb-1">{label}</p>
            <p className={`text-xl font-extrabold leading-none ${color}`}>{naira(value)}</p>
            <p className="text-[11px] text-gray-400 mt-1.5 leading-snug">{sub}</p>
          </div>
        ))}
      </div>

      {/* Chart + sidebar */}
      <div className="flex gap-5 items-start">
        <div className="flex-1 min-w-0">
          <BarChartEmpty />
        </div>
        <div className="hidden lg:block w-64 shrink-0">
          <EarningsSidebar />
        </div>
      </div>
    </div>
  );
}
