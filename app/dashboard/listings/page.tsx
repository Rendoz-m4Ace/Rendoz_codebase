'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  Image as ImageIcon,
  RefreshCw,
  Search,
  MoreHorizontal,
  Edit,
  Eye,
  PauseCircle,
  Archive,
  Zap,
  Star,
  Camera,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { listingsApi } from '@/lib/api-client';
import type { Listing, ListingStatus } from '@/lib/listings';
import ListingStatusModal, {
  type ListingModalState,
} from '@/component/dashboard/listings/ListingStatusModal';

// ── Formatters ────────────────────────────────────────────────────────────────

const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const shortDate = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric',
  month: 'short',
});

// ── Status badge ──────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<ListingStatus, { label: string; cls: string }> = {
  active:         { label: 'Active',      cls: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  pending_review: { label: 'In review',   cls: 'text-amber-700 bg-amber-50 border-amber-200' },
  draft:          { label: 'Draft',       cls: 'text-gray-600 bg-gray-100 border-gray-200' },
  rejected:       { label: 'Rejected',    cls: 'text-red-600 bg-red-50 border-red-200' },
};

function StatusPill({ status, draftPct }: { status: ListingStatus; draftPct?: number }) {
  const { label, cls } = STATUS_BADGE[status];
  const displayLabel =
    status === 'draft' && draftPct !== undefined ? `Draft · ${draftPct}%` : label;
  return (
    <span className={`inline-block text-xs font-semibold border px-2.5 py-0.5 rounded-full whitespace-nowrap ${cls}`}>
      {displayLabel}
    </span>
  );
}

// ── Dropdown menu ─────────────────────────────────────────────────────────────

interface DropdownItem {
  icon: React.ElementType;
  label: string;
  danger?: boolean;
  onClick: () => void;
}

function ActionDropdown({
  items,
  onClose,
}: {
  items: DropdownItem[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute right-0 top-9 z-30 w-52 bg-white border border-gray-200 rounded-2xl shadow-xl py-1.5 overflow-hidden"
    >
      {items.map(({ icon: Icon, label, danger, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={() => { onClick(); onClose(); }}
          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors hover:bg-gray-50 ${
            danger ? 'text-red-600' : 'text-gray-800'
          }`}
        >
          <Icon className="h-4 w-4 shrink-0 text-gray-400" />
          {label}
        </button>
      ))}
    </div>
  );
}

// ── Performance text ─────────────────────────────────────────────────────────

function PerformanceText({ listing }: { listing: Listing }) {
  const updated = shortDate.format(new Date(listing.updatedAt));
  const created = shortDate.format(new Date(listing.createdAt));

  if (listing.status === 'active') {
    return (
      <div>
        <p className="text-sm text-gray-700">No bookings yet</p>
        <p className="text-xs text-gray-400">Listed {created}</p>
      </div>
    );
  }
  if (listing.status === 'pending_review') {
    return (
      <div>
        <p className="text-sm text-gray-700">Submitted {created}</p>
        <p className="text-xs text-gray-400">Usually under 24 hours</p>
      </div>
    );
  }
  if (listing.status === 'rejected') {
    return (
      <div>
        <p className="text-sm font-semibold text-red-600 leading-snug max-w-[180px]">
          {listing.rejectionReason ?? 'See rejection reason'}
        </p>
        <p className="text-xs text-gray-400">Rejected {updated}</p>
      </div>
    );
  }
  if (listing.status === 'draft') {
    return (
      <div>
        <p className="text-sm text-gray-700">Missing photos and availability</p>
        <p className="text-xs text-gray-400">Saved {updated}</p>
      </div>
    );
  }
  return null;
}

// ── Row action buttons ────────────────────────────────────────────────────────

function RowActions({
  listing,
  onOpenModal,
}: {
  listing: Listing;
  onOpenModal: (state: ListingModalState) => void;
}) {
  const [open, setOpen] = useState(false);

  const dropdownItems: DropdownItem[] = [
    {
      icon: Edit,
      label: 'Edit listing',
      onClick: () => {},
    },
    {
      icon: Zap,
      label: 'Update availability',
      onClick: () => {},
    },
    {
      icon: Eye,
      label: 'View public page',
      onClick: () => onOpenModal('active'),
    },
    {
      icon: PauseCircle,
      label: 'Pause listing',
      onClick: () => {},
    },
    {
      icon: Archive,
      label: 'Archive',
      danger: true,
      onClick: () => {},
    },
  ];

  if (listing.status === 'active') {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenModal('active')}
          className="h-9 px-4 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Edit
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="h-9 w-9 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
            aria-label="More actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {open && <ActionDropdown items={dropdownItems} onClose={() => setOpen(false)} />}
        </div>
      </div>
    );
  }

  if (listing.status === 'pending_review') {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenModal('pending_review')}
          className="h-9 px-4 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Edit
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="h-9 w-9 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
            aria-label="More actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {open && <ActionDropdown items={dropdownItems} onClose={() => setOpen(false)} />}
        </div>
      </div>
    );
  }

  if (listing.status === 'rejected') {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenModal('rejected')}
          className="h-9 px-4 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
        >
          Fix &amp; resubmit
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="h-9 w-9 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
            aria-label="More actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {open && <ActionDropdown items={dropdownItems} onClose={() => setOpen(false)} />}
        </div>
      </div>
    );
  }

  if (listing.status === 'draft') {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/dashboard/listings/new"
          className="h-9 px-4 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Continue
        </Link>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="h-9 w-9 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
            aria-label="More actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {open && <ActionDropdown items={dropdownItems} onClose={() => setOpen(false)} />}
        </div>
      </div>
    );
  }

  return null;
}

// ── Table row ─────────────────────────────────────────────────────────────────

function ListingRow({
  listing,
  onOpenModal,
}: {
  listing: Listing;
  onOpenModal: (state: ListingModalState) => void;
}) {
  const cover = listing.photos[0];

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors group">
      {/* Listing */}
      <td className="py-4 px-5">
        <div className="flex items-center gap-3">
          {/* Thumbnail */}
          <div className="h-14 w-20 rounded-xl bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
            ) : (
              <Camera className="h-5 w-5 text-gray-300" />
            )}
          </div>
          {/* Text */}
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 truncate max-w-[200px]">
              {listing.title || 'Untitled draft'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {listing.category}
              {listing.location ? ` · ${listing.location}` : ''}
            </p>
          </div>
        </div>
      </td>

      {/* Status */}
      <td className="py-4 px-3">
        <StatusPill status={listing.status} />
      </td>

      {/* Price */}
      <td className="py-4 px-3">
        {listing.pricing.daily ? (
          <span className="text-sm font-semibold text-gray-900">
            {naira.format(listing.pricing.daily)}/day
          </span>
        ) : (
          <span className="text-sm text-gray-400">Not set</span>
        )}
      </td>

      {/* Performance */}
      <td className="py-4 px-3">
        <PerformanceText listing={listing} />
      </td>

      {/* Actions */}
      <td className="py-4 px-3 text-right">
        <RowActions listing={listing} onOpenModal={onOpenModal} />
      </td>
    </tr>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ tab }: { tab: TabKey }) {
  const isAll = tab === 'all';
  return (
    <tr>
      <td colSpan={5}>
        <div className="py-16 flex flex-col items-center text-center px-4">
          <div className="h-14 w-14 rounded-2xl bg-orange-50 flex items-center justify-center mb-4">
            <ImageIcon className="h-6 w-6 text-orange-300" />
          </div>
          <p className="text-sm font-bold text-gray-800">
            {isAll ? 'No listings yet' : `No ${tab.replace('_', ' ')} listings`}
          </p>
          <p className="text-xs text-gray-400 mt-1 max-w-xs leading-relaxed">
            {isAll
              ? 'List an item you own and start earning when renters book it.'
              : 'Nothing here yet.'}
          </p>
          {isAll && (
            <Link
              href="/dashboard/listings/new"
              className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" /> Create your first listing
            </Link>
          )}
        </div>
      </td>
    </tr>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

type TabKey = 'all' | ListingStatus;

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all',            label: 'All' },
  { key: 'active',         label: 'Active' },
  { key: 'pending_review', label: 'Pending' },
  { key: 'rejected',       label: 'Rejected' },
  { key: 'draft',          label: 'Draft' },
];

// ── Stat strip ────────────────────────────────────────────────────────────────

function StatStrip({ counts }: { counts: Record<TabKey, number> }) {
  const stats = [
    { icon: CheckCircle2, label: 'Active',   value: counts.active,         color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { icon: Clock,        label: 'Pending',  value: counts.pending_review, color: 'text-amber-500',   bg: 'bg-amber-50' },
    { icon: XCircle,      label: 'Rejected', value: counts.rejected,       color: 'text-red-500',     bg: 'bg-red-50' },
    { icon: FileEdit,     label: 'Drafts',   value: counts.draft,          color: 'text-gray-500',    bg: 'bg-gray-100' },
  ];

  return (
    <div className="hidden md:grid grid-cols-4 gap-3 mb-5">
      {stats.map(({ icon: Icon, label, value, color, bg }) => (
        <div key={label} className="rounded-2xl border border-gray-200 bg-white p-4 flex items-center gap-3">
          <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
            <Icon className={`h-[18px] w-[18px] ${color}`} />
          </div>
          <div>
            <p className="text-xl font-extrabold text-gray-900 leading-none">{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DashboardListingsPage() {
  const { user } = useAuth();

  const [listings, setListings]   = useState<Listing[] | null>(null);
  const [error, setError]         = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [search, setSearch]       = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Status modal
  const [modalListing, setModalListing] = useState<Listing | null>(null);
  const [modalState, setModalState]     = useState<ListingModalState>('pending_review');

  const openModal = (listing: Listing, state: ListingModalState) => {
    setModalListing(listing);
    setModalState(state);
  };

  // Fetch listings
  useEffect(() => {
    let cancelled = false;
    listingsApi.mine().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setListings(result.data.listings);
        setError('');
      } else {
        setError(result.error);
      }
    });
    return () => { cancelled = true; };
  }, [reloadKey]);

  const counts = useMemo<Record<TabKey, number>>(() => {
    const c = { all: 0, active: 0, pending_review: 0, draft: 0, rejected: 0 };
    for (const l of listings ?? []) {
      c.all += 1;
      if (l.status in c) (c as Record<string, number>)[l.status] += 1;
    }
    return c;
  }, [listings]);

  const visible = useMemo(() => {
    const base = (listings ?? []).filter((l) =>
      activeTab === 'all' ? true : l.status === activeTab,
    );
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return base.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.location?.toLowerCase().includes(q),
    );
  }, [listings, activeTab, search]);

  return (
    <div className="max-w-6xl mx-auto space-y-0">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">My Listings</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Everything you rent out on Rendoz, in every state.
          </p>
        </div>
        <Link
          href="/dashboard/listings/new"
          className="shrink-0 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors shadow-sm shadow-orange-200"
        >
          <Plus className="h-4 w-4" /> Add new listing
        </Link>
      </div>

      {/* ── Stat strip ── */}
      <StatStrip counts={counts} />

      {/* ── Main table card ── */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">

        {/* Tabs + search bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 pt-4 pb-0 border-b border-gray-100">
          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-3 shrink-0">
            {TABS.map(({ key, label }) => {
              const count = counts[key];
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`shrink-0 h-9 px-4 rounded-full text-sm font-semibold transition-all border ${
                    isActive
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  {label}
                  {count > 0 && (
                    <span className={`ml-1.5 text-xs ${isActive ? 'text-white/80' : 'text-gray-400'}`}>
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative mb-3 w-full sm:w-56 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
            <input
              type="search"
              placeholder="Search listings"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-4 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Table */}
        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-3 inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </button>
          </div>
        ) : listings === null ? (
          <div className="py-16 flex justify-center">
            <div className="h-6 w-6 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="py-3 px-5 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400 w-[40%]">
                    Listing
                  </th>
                  <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Status
                  </th>
                  <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Price
                  </th>
                  <th className="py-3 px-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Performance
                  </th>
                  <th className="py-3 px-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    &nbsp;
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <EmptyState tab={activeTab} />
                ) : (
                  visible.map((listing) => (
                    <ListingRow
                      key={listing.id}
                      listing={listing}
                      onOpenModal={(state) => openModal(listing, state)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Listings count footer ── */}
      {listings && listings.length > 0 && (
        <p className="text-xs text-gray-400 text-center pt-4">
          {counts.all} listing{counts.all !== 1 ? 's' : ''} total
          {search && ` · ${visible.length} match${visible.length !== 1 ? 'es' : ''} for "${search}"`}
        </p>
      )}

      {/* ── Status modal ── */}
      {modalListing && (
        <ListingStatusModal
          state={modalState}
          listing={{
            id: modalListing.id,
            title: modalListing.title,
            category: modalListing.category,
            pricePerDay: modalListing.pricing.daily,
            photos: modalListing.photos,
          }}
          reviewerNote={modalListing.rejectionReason ?? undefined}
          submittedAt={new Date(modalListing.createdAt)}
          onClose={() => setModalListing(null)}
          onEdit={() => setModalListing(null)}
        />
      )}
    </div>
  );
}
