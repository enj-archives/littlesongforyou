import { useEffect, useState } from 'react';
import { Check, Copy, Pause, Play, X } from 'lucide-react';
import { Dedication } from '../types';
import { formatDuration } from '../data/dedications';
import { ArtworkImage } from './ArtworkImage';

interface DedicationModalProps {
  dedication: Dedication | null;
  isPlaying: boolean;
  elapsedSec: number;
  onClose: () => void;
  onTogglePlay: (dedication: Dedication) => void;
}

export function DedicationModal({
  dedication,
  isPlaying,
  elapsedSec,
  onClose,
  onTogglePlay,
}: DedicationModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!dedication) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dedication, onClose]);

  if (!dedication) return null;

  const handleCopy = async () => {
    const shareText = `To: ${dedication.recipient}\n"${dedication.message}"\n— ${dedication.songTitle} by ${dedication.artist} (Sent via LittleSongForYou)`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const progressPct = isPlaying
    ? Math.min(100, (elapsedSec / Math.max(1, dedication.durationSec)) * 100)
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-recipient-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-2xl border border-[#E6E4DF] bg-white p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#5E5D59]">
            <span>{dedication.mood}</span>
            <span aria-hidden="true">·</span>
            <span>{dedication.createdAtLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{dedication.plays} plays</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dedication"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5E5D59] hover:bg-[#F3F1EC] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2
          id="modal-recipient-title"
          className="mt-4 font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413]"
        >
          To: {dedication.recipient}
        </h2>

        <p className="mt-4 text-base leading-relaxed text-[#2D2C2A] whitespace-pre-line">
          {dedication.message}
        </p>

        <p className="mt-4 text-sm text-[#5E5D59]">
          Dedicated by <span className="font-medium text-[#141413]">{dedication.sender}</span>
        </p>

        <div className="mt-6 border-t border-[#EEECE7] pt-5">
          <div className="flex items-center gap-4">
            <ArtworkImage
              src={dedication.coverImage}
              alt={`${dedication.songTitle} cover art`}
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-[#141413]">
                {dedication.songTitle}
              </p>
              <p className="truncate text-sm text-[#5E5D59]">{dedication.artist}</p>
            </div>
            <button
              type="button"
              onClick={() => onTogglePlay(dedication)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Listen</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EAE7E0]">
              <div
                className="h-full bg-[#1E3A8A] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-xs tabular-nums text-[#5E5D59]">
              {isPlaying ? formatDuration(elapsedSec) : '00:00'} /{' '}
              {formatDuration(dedication.durationSec)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#EEECE7] pt-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-[#DCD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                <span>Copied Note</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Dedication</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
