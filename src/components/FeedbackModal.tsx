import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

const FEEDBACK_STORAGE_KEY = 'littlesongforyou_feedback_v1';

export function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('Suggestion');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
    if (!note.trim()) {
      setError('Please write a short message before sending feedback.');
      return;
    }

    setSubmitting(true);
    const payload = {
      name: name.trim() || 'Visitor',
      topic,
      note: note.trim(),
    };

    try {
      const res = await fetch('/api/feedback', {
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
      const existingRaw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
      const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
      const next = [
        {
          id: `fb-${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
        },
        ...(Array.isArray(existing) ? existing : []),
      ];
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }

    setSubmitting(false);
    setError('');
    setSubmitted(true);
    setName('');
    setNote('');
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
      aria-labelledby="feedback-modal-title"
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
              id="feedback-modal-title"
              className="font-editorial text-2xl font-semibold tracking-tight text-[#141413]"
            >
              Send Feedback
            </h2>
            <p className="mt-1 text-xs text-[#5E5D59]">
              Share ideas, report a broken link, or let us know how LittleSongForYou
              feels.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close feedback modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5E5D59] hover:bg-[#F3F1EC] hover:text-[#141413] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[#16A34A]" />
            <p className="mt-2 text-sm font-semibold text-[#14532D]">
              Thank you for your feedback!
            </p>
            <p className="mt-1 text-xs text-[#166534]">
              Your note has been saved.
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
                htmlFor="feedback-topic"
                className="block text-xs font-semibold text-[#141413]"
              >
                Topic
              </label>
              <select
                id="feedback-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-sm text-[#141413] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="Suggestion">Feature Suggestion</option>
                <option value="Bug Report">Issue / Bug Report</option>
                <option value="Kind Note">General Note</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="feedback-name"
                className="block text-xs font-semibold text-[#141413]"
              >
                Your Name (Optional)
              </label>
              <input
                id="feedback-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Anonymous"
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="feedback-note"
                className="block text-xs font-semibold text-[#141413]"
              >
                Message *
              </label>
              <textarea
                id="feedback-note"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                placeholder="Write your feedback here..."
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
                {submitting ? 'Sending...' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
