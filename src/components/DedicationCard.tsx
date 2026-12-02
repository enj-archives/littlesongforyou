import { useState } from 'react';
import { ExternalLink, Pause, Play, X } from 'lucide-react';
import { CardTone, Dedication } from '../types';
import { formatSeconds } from '../data/dedications';
import { ArtworkImage } from './ArtworkImage';

interface DedicationCardProps {
  dedication: Dedication;
  isPlaying: boolean;
  elapsedSec: number;
  durationSec: number;
  onTogglePlay: (dedication: Dedication) => void;
  onOpenDetail: (dedication: Dedication) => void;
}

const TONE_STYLES: Record<
  CardTone,
  {
    surface: string;
    heading: string;
    body: string;
    muted: string;
    divider: string;
    playBtn: string;
    progressTrack: string;
    progressFill: string;
  }
> = {
  ivory: {
    surface: 'bg-white border-[#E6E4DF] hover:border-[#C9C5BC]',
    heading: 'text-[#141413]',
    body: 'text-[#2D2C2A]',
    muted: 'text-[#5E5D59]',
    divider: 'border-[#EEECE7]',
    playBtn: 'bg-[#141413] text-white hover:bg-[#2B2B28]',
    progressTrack: 'bg-[#EAE7E0]',
    progressFill: 'bg-[#1E3A8A]',
  },
  mist: {
    surface: 'bg-[#F3F6FA] border-[#DCE3EE] hover:border-[#B9C7DB]',
    heading: 'text-[#101828]',
    body: 'text-[#263245]',
    muted: 'text-[#526075]',
    divider: 'border-[#E1E7F0]',
    playBtn: 'bg-[#1E3A8A] text-white hover:bg-[#172E6E]',
    progressTrack: 'bg-[#DDE5F0]',
    progressFill: 'bg-[#1E3A8A]',
  },
  linen: {
    surface: 'bg-[#F6F3EC] border-[#E5DEC9] hover:border-[#C9BE9F]',
    heading: 'text-[#1A1814]',
    body: 'text-[#332F28]',
    muted: 'text-[#665F54]',
    divider: 'border-[#E9E2D2]',
    playBtn: 'bg-[#1A1814] text-[#FAF9F7] hover:bg-[#332F28]',
    progressTrack: 'bg-[#E5DEC9]',
    progressFill: 'bg-[#1A1814]',
  },
  obsidian: {
    surface: 'bg-[#171716] border-[#2C2C29] hover:border-[#44443F]',
    heading: 'text-[#FAF9F7]',
    body: 'text-[#DCDAD4]',
    muted: 'text-[#9B9890]',
    divider: 'border-[#2A2A27]',
    playBtn: 'bg-[#FAF9F7] text-[#141413] hover:bg-[#E5E3DD]',
    progressTrack: 'bg-[#2B2B28]',
    progressFill: 'bg-[#93C5FD]',
  },
};

export function DedicationCard({
  dedication,
  isPlaying,
  elapsedSec,
  durationSec,
  onTogglePlay,
  onOpenDetail,
}: DedicationCardProps) {
  const [fallbackEmbedOpen, setFallbackEmbedOpen] = useState(false);
  const styles = TONE_STYLES[dedication.tone];

  const hasMp3Preview = Boolean(dedication.previewUrl);
  const effectiveDuration = durationSec > 0 ? durationSec : 30;
  const progressPct = isPlaying
    ? Math.min(100, (elapsedSec / effectiveDuration) * 100)
    : 0;

  const handlePlayClick = () => {
    if (hasMp3Preview) {
      onTogglePlay(dedication);
    } else if (dedication.spotifyTrackId) {
      setFallbackEmbedOpen(true);
    }
  };

  return (
    <article
      className={`flex flex-col justify-between rounded-xl border p-6 transition-colors duration-150 ${styles.surface}`}
    >
      <div>
        {/* Quiet 1-line unboxed metadata */}
        <div className={`flex items-center justify-between gap-3 text-xs ${styles.muted}`}>
          <div className="flex items-center gap-2 truncate">
            <span>{hasMp3Preview ? '30s Preview' : 'Spotify'}</span>
            <span aria-hidden="true">·</span>
            <span>{dedication.createdAtLabel}</span>
          </div>
          {dedication.spotifyUrl && (
            <a
              href={dedication.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${dedication.songTitle} on Spotify`}
              className={`inline-flex items-center gap-1 shrink-0 hover:underline ${styles.muted}`}
            >
              <span>Spotify</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {/* Recipient & Dedication Message */}
        <button
          type="button"
          onClick={() => onOpenDetail(dedication)}
          className="mt-3 block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          <h3
            className={`font-editorial text-xl font-semibold tracking-tight leading-snug ${styles.heading}`}
          >
            To: {dedication.recipient}
          </h3>
          <p className={`mt-3 text-[15px] leading-relaxed line-clamp-4 ${styles.body}`}>
            {dedication.message}
          </p>
        </button>
      </div>

      {/* Track Strip separated by hairline divider */}
      <div className={`mt-6 border-t pt-4 ${styles.divider}`}>
        {fallbackEmbedOpen && dedication.spotifyTrackId ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className={`truncate ${styles.muted}`}>
                From {dedication.sender}
              </span>
              <button
                type="button"
                onClick={() => setFallbackEmbedOpen(false)}
                className={`inline-flex items-center gap-1 font-medium hover:underline cursor-pointer ${styles.muted}`}
              >
                <X className="h-3.5 w-3.5" />
                <span>Hide</span>
              </button>
            </div>
            <iframe
              title={`${dedication.songTitle} on Spotify`}
              src={`https://open.spotify.com/embed/track/${dedication.spotifyTrackId}?utm_source=generator`}
              width="100%"
              height="80"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-lg border-0"
            />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3.5">
              <ArtworkImage
                src={dedication.coverImage}
                alt={`${dedication.songTitle} cover artwork`}
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />

              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-semibold ${styles.heading}`}>
                  {dedication.songTitle}
                </p>
                <p className={`truncate text-xs ${styles.muted}`}>
                  {dedication.artist} · From {dedication.sender}
                </p>
              </div>

              {(hasMp3Preview || dedication.spotifyTrackId) && (
                <button
                  type="button"
                  onClick={handlePlayClick}
                  aria-label={
                    isPlaying
                      ? `Pause ${dedication.songTitle}`
                      : `Play 30-second preview of ${dedication.songTitle}`
                  }
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${styles.playBtn}`}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px]" />
                  )}
                </button>
              )}
            </div>

            {hasMp3Preview && (
              <div className="mt-3 flex items-center gap-3">
                <div
                  className={`h-1 flex-1 overflow-hidden rounded-full ${styles.progressTrack}`}
                >
                  <div
                    className={`h-full transition-all duration-200 ${styles.progressFill}`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className={`font-mono text-[11px] tabular-nums ${styles.muted}`}>
                  {isPlaying ? formatSeconds(elapsedSec) : '00:00'} /{' '}
                  {formatSeconds(effectiveDuration)}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
}
