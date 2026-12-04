import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface ReportModalProps {
  open: boolean;
  defaultNoteLink?: string;
  onClose: () => void;
}

const REPORT_STORAGE_KEY = 'littlesongforyou_reports_v1';

function isValidNoteLink(link: string): boolean {
  const trimmed = link.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) {
    return false;
  }
  if (
    trimmed.startsWith('#song/') ||
    trimmed.startsWith('/#song/') ||
    trimmed.startsWith('/song/') ||
    trimmed.startsWith('ded-')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ReportModal({
  open,
  defaultNoteLink = '',
  onClose,
}: ReportModalProps) {
  const [noteLink, setNoteLink] = useState(defaultNoteLink);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setNoteLink(defaultNoteLink);
      setError('');
      setSubmitted(false);
    }
  }, [open, defaultNoteLink]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedLink = noteLink.trim();
    if (!cleanedLink) {
      setError('Please paste the link of the note you want to report.');
      return;
    }
    if (!isValidNoteLink(cleanedLink)) {
      setError('Please enter a valid note URL (for example: https://littlesongforyou.pages.dev/#song/...).');
      return;
    }

    setSubmitting(true);
    const payload = {
      noteLink: cleanedLink,
      reason: reason.trim(),
    };

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => null)) as { error?: string } | null;
        if (errData?.error) {
          setError(errData.error);
          setSubmitting(false);
          return;
        }
      }
    } catch {
      // Ignore network errors and save locally
    }

    try {
      const existingRaw = window.localStorage.getItem(REPORT_STORAGE_KEY);
      const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
      const next = [
        {
          id: `rep-${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
        },
        ...(Array.isArray(existing) ? existing : []),
      ];
      window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }

    setSubmitting(false);
    setError('');
    setSubmitted(true);
    setNoteLink('');
    setReason('');
  };

  const handleClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#E6E4DF] bg-white p-6 sm:p-7 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="report-modal-title"
              className="font-editorial text-2xl font-semibold tracking-tight text-[#141413]"
            >
              Report a Submission
            </h2>
            <p className="mt-1 text-xs text-[#5E5D59]">
              Paste the link of the message you want to report or request to take down.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close report modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5E5D59] hover:bg-[#F3F1EC] hover:text-[#141413] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[#16A34A]" />
            <p className="mt-2 text-sm font-semibold text-[#14532D]">
              Report submitted
            </p>
            <p className="mt-1 text-xs text-[#166534]">
              Your request has been saved for review.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-4 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
              >
                {error}
              </p>
            )}

            <div>
              <label
                htmlFor="report-note-link"
                className="block text-xs font-semibold text-[#141413]"
              >
                Link of Note *
              </label>
              <input
                id="report-note-link"
                type="text"
                value={noteLink}
                onChange={(e) => setNoteLink(e.target.value)}
                maxLength={300}
                placeholder="https://littlesongforyou.pages.dev/#song/..."
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-reason"
                className="block text-xs font-semibold text-[#141413]"
              >
                Reason for Reporting / Takedown (Optional)
              </label>
              <textarea
                id="report-reason"
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={1000}
                placeholder="Optionally explain why you want this note reviewed or taken down..."
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#DCD9D0] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172E6E] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
