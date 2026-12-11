'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus, Camera, CheckCircle2, Clock, X, MessageSquare,
  Star, ShieldCheck, Inbox, AlertCircle,
} from 'lucide-react';
import { getOwnerBookings, type Booking, type BookingStatus } from '@/lib/bookings';

// ── Formatters ────────────────────────────────────────────────────────────────

const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });

function shortRange(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const mo = new Intl.DateTimeFormat('en-NG', { month: 'short' });
  const d  = (d: Date) => d.getDate();
  if (s.getMonth() === e.getMonth()) return `${mo.format(s)} ${d(s)} – ${d(e)}`;
  return `${mo.format(s)} ${d(s)} – ${mo.format(e)} ${d(e)}`;
}

function dayCount(start: string, end: string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.round(ms / 86_400_000);
}

function fmt(iso: string) {
  return new Intl.DateTimeFormat('en-NG', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(iso));
}

// ── Avatar ────────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-orange-500','bg-blue-600','bg-emerald-600',
  'bg-violet-600','bg-rose-500','bg-teal-600','bg-amber-600',
];

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(n => n[0]?.toUpperCase() ?? '').join('');
  const color = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  const sz = size === 'sm' ? 'h-7 w-7 text-[10px]' : size === 'lg' ? 'h-11 w-11 text-sm' : 'h-9 w-9 text-xs';
  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center font-bold text-white shrink-0 select-none`}>
      {initials}
    </div>
  );
}

// ── Status config ─────────────────────────────────────────────────────────────

type TableStatusKey = BookingStatus | 'handover_tomorrow' | 'done_paying';

function StatusChip({ status, daysLeft }: { status: BookingStatus; daysLeft?: number }) {
  if (status === 'requested') {
    const label = daysLeft !== undefined ? `Reply in ${daysLeft}h` : 'Reply now';
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold border border-orange-200 bg-orange-50 text-orange-600 px-2.5 py-1 rounded-full whitespace-nowrap">
        <Clock className="h-3 w-3" />{label}
      </span>
    );
  }
  if (status === 'upcoming') return (
    <span className="text-xs font-semibold text-blue-600 whitespace-nowrap">Handover tomorrow</span>
  );
  if (status === 'active') return (
    <span className="text-xs font-semibold text-emerald-600 whitespace-nowrap">Done · paying out</span>
  );
  if (status === 'completed') return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-full whitespace-nowrap">
      <CheckCircle2 className="h-3 w-3" />Completed · paid
    </span>
  );
  if (status === 'cancelled') return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold border border-red-200 bg-red-50 text-red-500 px-2.5 py-1 rounded-full whitespace-nowrap">
      <X className="h-3 w-3" />Cancelled by renter
    </span>
  );
  return null;
}

// ── REQUEST DETAIL CARD ───────────────────────────────────────────────────────

function RequestCard({ booking }: { booking: Booking }) {
  const days  = dayCount(booking.startDate, booking.endDate);
  const daily = booking.totalAmount / days;
  const commission = Math.round(booking.totalAmount * 0.1);
  const youGet = booking.ownerPayout;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Urgency banner */}
      <div className="flex items-center gap-2.5 bg-amber-50 border-b border-amber-100 px-5 py-3">
        <Clock className="h-4 w-4 text-amber-500 shrink-0" />
        <p className="text-sm text-amber-800">
          Reply within <span className="font-bold">21 hours</span> or the request expires and{' '}
          <span className="font-semibold">{booking.renterName.split(' ')[0]}</span> isn&apos;t charged.
        </p>
      </div>

      <div className="p-5 space-y-5">
        {/* Listing row */}
        <div className="flex items-center gap-4">
          <div className="h-20 w-28 rounded-xl bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
            <Camera className="h-6 w-6 text-gray-300" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-extrabold text-gray-900">{booking.listingTitle}</h3>
            <p className="text-sm text-gray-500 mt-0.5">
              {fmt(booking.startDate)} – {fmt(booking.endDate)} · {days} day{days !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {booking.renterName.split(' ')[0]} collects from Lekki Phase 1
            </p>
            <p className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold mt-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              These dates are free on your calendar
            </p>
          </div>
          <span className="shrink-0 text-xs font-semibold border border-orange-200 bg-orange-50 text-orange-600 px-2.5 py-1 rounded-full">
            Request · #{booking.reference}
          </span>
        </div>

        {/* Renter info */}
        <div className="flex items-center justify-between gap-3 py-4 border-t border-b border-gray-100">
          <div className="flex items-center gap-3">
            <Avatar name={booking.renterName} size="lg" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-900">{booking.renterName}</span>
                {booking.renterVerified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                    <ShieldCheck className="h-2.5 w-2.5" />Verified renter
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                ★ 4.8 from 6 rentals · joined May 2025 · NIN verified
              </p>
            </div>
          </div>
          <button className="text-sm font-semibold text-orange-500 hover:underline underline-offset-2">
            View profile
          </button>
        </div>

        {/* Message */}
        {booking.cancellationNote && (
          <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Message from {booking.renterName.split(' ')[0]}
            </p>
            <p className="text-sm text-gray-700 leading-relaxed">&quot;{booking.cancellationNote}&quot;</p>
          </div>
        )}

        {/* CTA row */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <button className="h-10 px-5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Decline
            </button>
            <button className="h-10 px-5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />
              Message {booking.renterName.split(' ')[0]}
            </button>
          </div>
          <button className="h-10 px-6 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors shadow-sm shadow-orange-200">
            Accept request
          </button>
        </div>
      </div>
    </div>
  );
}

// ── ALL BOOKINGS TABLE ────────────────────────────────────────────────────────

function TableRow({ booking }: { booking: Booking }) {
  const days = dayCount(booking.startDate, booking.endDate);
  const isRequest = booking.status === 'requested';

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
      {/* Booking */}
      <td className="py-4 px-5">
        <div className="flex items-center gap-3">
          <div className="h-12 w-16 rounded-xl bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
            <Camera className="h-4 w-4 text-gray-300" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">{booking.listingTitle}</p>
            <p className="text-xs text-gray-400">#{booking.reference}</p>
          </div>
        </div>
      </td>

      {/* Renter */}
      <td className="py-4 px-3">
        <div className="flex items-center gap-2">
          <Avatar name={booking.renterName} size="sm" />
          <span className="text-sm text-gray-700">{booking.renterName}</span>
        </div>
      </td>

      {/* Dates */}
      <td className="py-4 px-3">
        <span className="text-sm text-gray-700 whitespace-nowrap">
          {shortRange(booking.startDate, booking.endDate)}
        </span>
      </td>

      {/* You get */}
      <td className="py-4 px-3">
        {booking.status === 'cancelled'
          ? <span className="text-sm text-gray-400">₦0</span>
          : <span className="text-sm font-bold text-gray-900">{naira.format(booking.ownerPayout)}</span>
        }
      </td>

      {/* Status */}
      <td className="py-4 px-3">
        <StatusChip status={booking.status} daysLeft={isRequest ? 21 : undefined} />
      </td>

      {/* Action */}
      <td className="py-4 px-3 text-right">
        {isRequest ? (
          <button className="h-9 px-4 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors">
            Review
          </button>
        ) : booking.status === 'completed' ? (
          <Link href={`/dashboard/earnings/payouts`}
            className="h-9 px-4 rounded-full border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center">
            Payout
          </Link>
        ) : (
          <button className="h-9 px-4 rounded-full border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
            View
          </button>
        )}
      </td>
    </tr>
  );
}

// ── PRICING SIDEBAR ───────────────────────────────────────────────────────────

function PricingSidebar({ booking }: { booking: Booking }) {
  const days       = dayCount(booking.startDate, booking.endDate);
  const daily      = Math.round(booking.totalAmount / days);
  const commission = Math.round(booking.totalAmount * 0.1);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <p className="text-sm font-bold text-gray-900 mb-3">If you accept</p>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">Rental · {days} × {naira.format(daily)}</span>
            <span className="font-semibold text-gray-900">{naira.format(booking.totalAmount)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">Rendoz commission (10%)</span>
            <span className="font-bold text-red-500">−{naira.format(commission)}</span>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between gap-4">
          <span className="text-sm font-bold text-gray-900">You&apos;ll get</span>
          <span className="text-base font-extrabold text-orange-500">{naira.format(booking.ownerPayout)}</span>
        </div>
        <p className="mt-2 text-xs text-gray-400 leading-relaxed">
          {booking.renterName.split(' ')[0]} pays now and Rendoz holds it, plus a ₦50,000 deposit.
          You&apos;re paid within 24 hours of a good return.
        </p>
      </div>

      <div className="bg-amber-50 rounded-2xl border border-amber-100 p-4">
        <p className="text-sm font-bold text-gray-900 mb-1">Reply fast</p>
        <p className="text-xs text-gray-500 leading-relaxed">
          You usually reply within 1 hour. Owners who reply fast show higher in search.
        </p>
      </div>
    </div>
  );
}

// ── EMPTY STATE ───────────────────────────────────────────────────────────────

function EmptyState({ tab }: { tab: TabKey }) {
  const copy: Record<TabKey, { title: string; body: string }> = {
    all:       { title: 'No bookings yet',        body: 'When renters book your items, their reservations will appear here.' },
    requested: { title: 'No booking requests',    body: 'New requests from renters will show up here for you to accept or decline.' },
    upcoming:  { title: 'No upcoming rentals',    body: 'Confirmed bookings that haven\'t started yet will appear here.' },
    active:    { title: 'No active rentals',       body: 'Rentals in progress will appear here.' },
    completed: { title: 'No completed rentals',   body: 'Finished rentals and their payouts will appear here.' },
    cancelled: { title: 'No cancelled bookings',  body: 'Good news — none of your bookings have been cancelled.' },
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-200 py-16 flex flex-col items-center text-center px-4">
      <div className="h-14 w-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <Inbox className="h-6 w-6 text-gray-400" />
      </div>
      <p className="text-sm font-bold text-gray-800">{copy[tab].title}</p>
      <p className="text-xs text-gray-400 mt-1.5 max-w-xs leading-relaxed">{copy[tab].body}</p>
      {tab === 'all' && (
        <Link href="/dashboard/listings/new"
          className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold">
          <Plus className="h-3.5 w-3.5" /> Create a listing
        </Link>
      )}
    </div>
  );
}



// ── TABS ──────────────────────────────────────────────────────────────────────

type TabKey = 'all' | BookingStatus;

const TABS: { key: TabKey; label: string }[] = [
  { key: 'requested', label: 'Requests' },
  { key: 'upcoming',  label: 'Upcoming' },
  { key: 'active',    label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all',       label: 'All' },
];

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function DashboardBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  useEffect(() => {
    getOwnerBookings().then((real) => setBookings(real));
  }, []);

  const counts = useMemo<Record<TabKey, number>>(() => {
    const c = { all: bookings.length, requested: 0, upcoming: 0, active: 0, completed: 0, cancelled: 0 };
    for (const b of bookings) if (b.status in c) (c as Record<string, number>)[b.status] += 1;
    return c;
  }, [bookings]);

  const [activeTab, setActiveTab] = useState<TabKey>('requested');
  const visible = activeTab === 'all' ? bookings : bookings.filter(b => b.status === activeTab);

  // Show "Requests" detail view when on that tab and there are requests
  const requestBookings = bookings.filter(b => b.status === 'requested');
  const showRequestView = activeTab === 'requested' && requestBookings.length > 0;
  const showTableView   = activeTab === 'all' || (activeTab !== 'requested');

  return (
    <div className="max-w-6xl mx-auto space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Bookings</h1>
        <p className="text-sm text-gray-400 mt-0.5">Requests to reply to, and every booking on your listings.</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map(({ key, label }) => {
          const count   = counts[key];
          const isActive = activeTab === key;
          const isOrange = isActive && (key === 'requested' || key === 'all');
          return (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`h-9 px-4 rounded-full text-sm font-semibold transition-all border ${
                isOrange
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : isActive
                  ? 'bg-gray-900 border-gray-900 text-white'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-800 bg-white'
              }`}
            >
              {label}
              {count > 0 && (
                <span className={`ml-1.5 text-xs ${isActive ? 'opacity-80' : 'opacity-60'}`}>
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Requests view: detail card + pricing sidebar ── */}
      {showRequestView && (
        <div className="flex gap-5 items-start">
          <div className="flex-1 min-w-0 space-y-4">
            {requestBookings.map(b => <RequestCard key={b.id} booking={b} />)}
          </div>
          <div className="hidden lg:block w-64 shrink-0">
            <PricingSidebar booking={requestBookings[0]} />
          </div>
        </div>
      )}

      {/* ── All-bookings table view ── */}
      {showTableView && (
        visible.length === 0 ? (
          <EmptyState tab={activeTab} />
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="py-3 px-5 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400 w-[30%]">Booking</th>
                    <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">Renter</th>
                    <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">Dates</th>
                    <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">You get</th>
                    <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">Status</th>
                    <th className="py-3 px-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-400">&nbsp;</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(b => <TableRow key={b.id} booking={b} />)}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Empty state when requests tab is selected but no requests */}
      {activeTab === 'requested' && requestBookings.length === 0 && (
        <EmptyState tab="requested" />
      )}
    </div>
  );
}
