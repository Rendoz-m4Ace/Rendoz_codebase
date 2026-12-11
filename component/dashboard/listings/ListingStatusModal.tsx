'use client';

/**
 * ListingStatusModal
 *
 * Shows a focused status screen after a listing is submitted.
 * Four states, each matching the provided design:
 *   - pending_review  → "Your listing is under review"
 *   - changes_needed  → "A few changes are needed"  (reviewer requested edits)
 *   - rejected        → "This listing wasn't approved"
 *   - active          → "Your listing is live"
 */

import { useEffect } from 'react';
import Link from 'next/link';
import { X, CheckCircle2, AlertTriangle, XCircle, Camera } from 'lucide-react';
import RendozLogo from '@/component/brand/RendozLogo';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ListingModalState =
  | 'pending_review'
  | 'changes_needed'
  | 'rejected'
  | 'active';

export interface ListingModalProps {
  state: ListingModalState;
  listing: {
    id: string;
    title: string;
    category: string;
    pricePerDay: number | null;
    photos: string[];
  };
  /** Reviewer / rejection note text — shown in changes_needed and rejected states */
  reviewerNote?: string;
  /** Bullet-point issues for changes_needed state */
  changeItems?: string[];
  /** Submission timestamp shown in the pending timeline */
  submittedAt?: Date;
  onClose: () => void;
  /** Called when "Edit Listing" / "Edit & Resubmit" is clicked */
  onEdit?: () => void;
}

// ── Formatters ────────────────────────────────────────────────────────────────

const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function fmt12h(d: Date) {
  return d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// ── Stepper ───────────────────────────────────────────────────────────────────

type StepDef = {
  label: string;
  status: 'done' | 'active' | 'pending';
};

function Stepper({ steps }: { steps: StepDef[] }) {
  return (
    <div className="flex items-start justify-center gap-0 mb-6">
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1;
        return (
          <div key={step.label} className="flex items-start">
            {/* Circle + label */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`h-9 w-9 rounded-full flex items-center justify-center border-2 transition-all ${
                  step.status === 'done'
                    ? 'bg-emerald-500 border-emerald-500'
                    : step.status === 'active'
                    ? 'bg-orange-500 border-orange-500'
                    : step.status === 'pending' && step.label === 'Changes\nNeeded'
                    ? 'bg-amber-400 border-amber-400'
                    : step.status === 'pending' && step.label === 'Rejected'
                    ? 'bg-red-500 border-red-500'
                    : 'bg-white border-gray-200'
                }`}
              >
                {step.status === 'done' ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-white" style={{ height: 18, width: 18 }} />
                ) : step.status === 'active' ? (
                  <span className="text-sm font-extrabold text-white">{i + 1}</span>
                ) : step.label === 'Changes\nNeeded' ? (
                  <span className="text-sm font-extrabold text-white">!</span>
                ) : step.label === 'Rejected' ? (
                  <XCircle className="h-[18px] w-[18px] text-white" />
                ) : (
                  <span className="text-sm font-semibold text-gray-400">{i + 1}</span>
                )}
              </div>
              <span
                className={`text-[11px] font-semibold text-center whitespace-pre-line leading-tight max-w-[60px] ${
                  step.status === 'active' || step.status === 'done'
                    ? step.label === 'Changes\nNeeded'
                      ? 'text-amber-600'
                      : step.label === 'Rejected'
                      ? 'text-red-600 font-bold'
                      : 'text-gray-800 font-bold'
                    : 'text-gray-400'
                }`}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {!isLast && (
              <div
                className={`h-0.5 w-10 mt-[18px] mx-1 rounded-full transition-colors ${
                  steps[i + 1]?.status === 'done' || step.status === 'done'
                    ? 'bg-emerald-400'
                    : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Listing Mini Card ─────────────────────────────────────────────────────────

type BadgeVariant = 'pending' | 'changes' | 'rejected' | 'active';

const BADGE: Record<BadgeVariant, { label: string; cls: string }> = {
  pending:  { label: 'Pending',           cls: 'text-orange-500 border-orange-200 bg-orange-50' },
  changes:  { label: 'Changes Requested', cls: 'text-amber-600 border-amber-200 bg-amber-50' },
  rejected: { label: 'Rejected',          cls: 'text-red-500 border-red-200 bg-red-50' },
  active:   { label: 'Active',            cls: 'text-emerald-600 border-emerald-200 bg-emerald-50' },
};

function ListingMiniCard({
  listing,
  badge,
  extraMeta,
}: {
  listing: ListingModalProps['listing'];
  badge: BadgeVariant;
  extraMeta?: string;
}) {
  const { label, cls } = BADGE[badge];
  const cover = listing.photos[0];
  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3 flex items-center gap-3">
      {/* Thumbnail */}
      <div className="h-12 w-12 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={listing.title} className="h-full w-full object-cover" />
        ) : (
          <Camera className="h-5 w-5 text-gray-300" />
        )}
      </div>

      {/* Meta */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-gray-900 truncate">{listing.title}</p>
        <p className="text-xs text-gray-400 truncate">
          {listing.category}
          {listing.pricePerDay ? ` · ${naira.format(listing.pricePerDay)} / day` : ''}
          {extraMeta ? ` · ${extraMeta}` : ''}
        </p>
      </div>

      {/* Badge */}
      <span className={`shrink-0 text-xs font-semibold border px-2.5 py-1 rounded-full ${cls}`}>
        {label}
      </span>
    </div>
  );
}

// ── Modal shell ───────────────────────────────────────────────────────────────

function ModalShell({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-y-auto max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-2">
          <RendozLogo variant="on-light" href="/" width={100} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 pb-7">{children}</div>
      </div>
    </div>
  );
}

// ── State: Pending Review ─────────────────────────────────────────────────────

function PendingReviewModal({
  listing,
  submittedAt,
  onClose,
  onEdit,
}: ListingModalProps) {
  const steps: StepDef[] = [
    { label: 'Submitted',      status: 'done' },
    { label: 'Under Review',   status: 'active' },
    { label: 'Live',           status: 'pending' },
  ];

  const timeStr = submittedAt ? fmt12h(submittedAt) : fmt12h(new Date());

  return (
    <ModalShell onClose={onClose}>
      <Stepper steps={steps} />

      {/* Icon */}
      <div className="flex justify-center mb-4">
        <div className="h-16 w-16 rounded-full bg-orange-100 flex items-center justify-center">
          <svg className="h-8 w-8 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
      </div>

      {/* Heading */}
      <h2 className="text-xl font-extrabold text-gray-900 text-center mb-2">
        Your listing is under review
      </h2>
      <p className="text-sm text-gray-500 text-center leading-relaxed mb-5">
        We&apos;re checking that &quot;{listing.title}&quot; meets Rendoz&apos;s quality guidelines.
        This usually takes less than 24 hours — we&apos;ll email you the moment it&apos;s approved.
      </p>

      {/* Mini card */}
      <ListingMiniCard listing={listing} badge="pending" />

      {/* Timeline */}
      <div className="mt-5 space-y-0">
        {/* Submitted */}
        <div className="flex gap-3">
          <div className="flex flex-col items-center pt-1">
            <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-3 w-3 text-white" />
            </div>
            <div className="w-px flex-1 bg-gray-200 my-1" />
          </div>
          <div className="pb-4">
            <p className="text-sm font-bold text-gray-900">Submitted</p>
            <p className="text-xs text-gray-400">Today, {timeStr}</p>
          </div>
        </div>

        {/* In review */}
        <div className="flex gap-3">
          <div className="flex flex-col items-center pt-1">
            <div className="h-5 w-5 rounded-full bg-orange-500 flex items-center justify-center shrink-0">
              <div className="h-2 w-2 rounded-full bg-white" />
            </div>
            <div className="w-px flex-1 bg-gray-200 my-1" />
          </div>
          <div className="pb-4">
            <p className="text-sm font-bold text-gray-900">In review</p>
            <p className="text-xs text-gray-400">Est. within 24 hours</p>
          </div>
        </div>

        {/* Approved & live */}
        <div className="flex gap-3">
          <div className="flex flex-col items-center pt-1">
            <div className="h-5 w-5 rounded-full border-2 border-gray-200 bg-white shrink-0" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">Approved &amp; live</p>
            <p className="text-xs text-gray-400">You&apos;ll get an email + push notification</p>
          </div>
        </div>
      </div>

      {/* Info banner */}
      <div className="mt-5 flex items-start gap-2.5 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
        <div className="mt-0.5 h-4 w-4 rounded-sm bg-orange-400 shrink-0 flex items-center justify-center">
          <span className="text-white text-[10px] font-black">i</span>
        </div>
        <p className="text-xs text-orange-800 leading-relaxed">
          You can still edit this listing while it&apos;s in review, but changes to photos, price,
          or description will restart the review.
        </p>
      </div>

      {/* Actions */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 pt-5">
        <button
          type="button"
          onClick={onEdit}
          className="text-sm font-semibold text-gray-700 underline underline-offset-2 hover:text-gray-900"
        >
          Edit Listing
        </button>
        <Link
          href="/dashboard"
          onClick={onClose}
          className="flex-1 max-w-[200px] h-11 flex items-center justify-center rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </ModalShell>
  );
}

// ── State: Changes Needed ─────────────────────────────────────────────────────

function ChangesNeededModal({
  listing,
  reviewerNote,
  changeItems = [],
  onClose,
  onEdit,
}: ListingModalProps) {
  const steps: StepDef[] = [
    { label: 'Submitted',         status: 'done' },
    { label: 'Reviewed',          status: 'done' },
    { label: 'Changes\nNeeded',   status: 'pending' },
  ];

  // Override last step to amber "active" look via label trick
  steps[2].status = 'active';

  return (
    <ModalShell onClose={onClose}>
      <Stepper steps={steps} />

      {/* Icon */}
      <div className="flex justify-center mb-4">
        <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center">
          <AlertTriangle className="h-8 w-8 text-amber-500" />
        </div>
      </div>

      {/* Heading */}
      <h2 className="text-xl font-extrabold text-gray-900 text-center mb-2">
        A few changes are needed
      </h2>
      <p className="text-sm text-gray-500 text-center leading-relaxed mb-5">
        Our team reviewed &quot;{listing.title}&quot; and needs a couple of things updated before
        it can go live. This won&apos;t count as a new listing — just pick up where you left off.
      </p>

      {/* Mini card */}
      <ListingMiniCard listing={listing} badge="changes" />

      {/* Reviewer notes */}
      {reviewerNote && (
        <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-4">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 mb-2">
            Reviewer Notes
          </p>
          <p className="text-sm text-amber-800 leading-relaxed">{reviewerNote}</p>
        </div>
      )}

      {/* Change items */}
      {changeItems.length > 0 && (
        <ul className="mt-4 space-y-2">
          {changeItems.map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <div className="h-5 w-5 rounded-full bg-amber-400 flex items-center justify-center shrink-0">
                <span className="text-white text-[10px] font-black">i</span>
              </div>
              <span className="text-sm text-gray-700">{item}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Actions */}
      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={onEdit}
          className="w-full h-12 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors"
        >
          Edit Listing
        </button>
        <button
          type="button"
          className="w-full h-12 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors"
        >
          Contact Support
        </button>
      </div>
    </ModalShell>
  );
}

// ── State: Rejected ───────────────────────────────────────────────────────────

function RejectedModal({
  listing,
  reviewerNote,
  onClose,
  onEdit,
}: ListingModalProps) {
  const steps: StepDef[] = [
    { label: 'Submitted', status: 'done' },
    { label: 'Reviewed',  status: 'done' },
    { label: 'Rejected',  status: 'pending' },
  ];
  // Drive the last step to red via its label
  steps[2].status = 'active';

  return (
    <ModalShell onClose={onClose}>
      <Stepper steps={steps} />

      {/* Icon */}
      <div className="flex justify-center mb-4">
        <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
          <XCircle className="h-8 w-8 text-red-500" />
        </div>
      </div>

      {/* Heading */}
      <h2 className="text-xl font-extrabold text-gray-900 text-center mb-2">
        This listing wasn&apos;t approved
      </h2>
      <p className="text-sm text-gray-500 text-center leading-relaxed mb-5">
        &quot;{listing.title}&quot; doesn&apos;t currently meet Rendoz&apos;s listing guidelines.
        You can review the reason below and resubmit once it&apos;s addressed.
      </p>

      {/* Mini card */}
      <ListingMiniCard listing={listing} badge="rejected" />

      {/* Rejection reason */}
      {reviewerNote && (
        <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-4">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-red-500 mb-2">
            Reason for Rejection
          </p>
          <p className="text-sm text-red-700 leading-relaxed">{reviewerNote}</p>
        </div>
      )}

      {/* Actions */}
      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={onEdit}
          className="w-full h-12 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors"
        >
          Edit &amp; Resubmit
        </button>
        <button
          type="button"
          className="w-full h-12 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors"
        >
          Contact Support
        </button>
        <div className="text-center">
          <button
            type="button"
            className="text-sm font-semibold text-gray-600 underline underline-offset-2 hover:text-gray-900"
          >
            View Listing Guidelines
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// ── State: Active / Live ──────────────────────────────────────────────────────

function ActiveModal({
  listing,
  onClose,
}: ListingModalProps) {
  const steps: StepDef[] = [
    { label: 'Submitted', status: 'done' },
    { label: 'Reviewed',  status: 'done' },
    { label: 'Live',      status: 'done' },
  ];

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/?listing=${listing.id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <ModalShell onClose={onClose}>
      <Stepper steps={steps} />

      {/* Icon */}
      <div className="flex justify-center mb-4">
        <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
        </div>
      </div>

      {/* Heading */}
      <h2 className="text-xl font-extrabold text-gray-900 text-center mb-2">
        Your listing is live
      </h2>
      <p className="text-sm text-gray-500 text-center leading-relaxed mb-5">
        &quot;{listing.title}&quot; has been approved and is now visible to renters near you.
      </p>

      {/* Mini card */}
      <ListingMiniCard listing={listing} badge="active" extraMeta="No reviews yet" />

      {/* Stats row */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: 'VIEWS',    value: 0 },
          { label: 'SAVES',    value: 0 },
          { label: 'REQUESTS', value: 0 },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-gray-50 py-3 flex flex-col items-center">
            <span className="text-xl font-extrabold text-gray-900">{value}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mt-0.5">{label}</span>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="mt-6 space-y-3">
        <Link
          href="/"
          onClick={onClose}
          className="w-full h-12 flex items-center justify-center rounded-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold transition-colors"
        >
          View Public Listing
        </Link>
        <button
          type="button"
          onClick={handleCopyLink}
          className="w-full h-12 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors"
        >
          Copy Share Link
        </button>
        <div className="text-center">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="text-sm font-semibold text-gray-600 underline underline-offset-2 hover:text-gray-900"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </ModalShell>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function ListingStatusModal(props: ListingModalProps) {
  switch (props.state) {
    case 'pending_review': return <PendingReviewModal {...props} />;
    case 'changes_needed': return <ChangesNeededModal {...props} />;
    case 'rejected':       return <RejectedModal {...props} />;
    case 'active':         return <ActiveModal {...props} />;
  }
}
