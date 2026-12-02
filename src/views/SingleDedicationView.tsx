import { useState } from 'react';
import { ArrowLeft, Check, Copy, ExternalLink, Pause, Play, Repeat } from 'lucide-react';
import { Dedication, NavTab, SpotifyTrack } from '../types';
import { formatSeconds } from '../data/dedications';
import { ArtworkImage } from '../components/ArtworkImage';

interface SingleDedicationViewProps {
  dedication: Dedication | null;
  isPlaying: boolean;
  elapsedSec: number;
  durationSec: number;
  onTogglePlay: (dedication: Dedication) => void;
  onReuseSong: (track: SpotifyTrack) => void;
  onNavigate: (tab: NavTab) => void;
}

export function SingleDedicationView({
  dedication,
  isPlaying,
  elapsedSec,
  durationSec,
  onTogglePlay,
  onReuseSong,
  onNavigate,
}: SingleDedicationViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!dedication) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#141413]">
          Dedication Not Found
        </h1>
        <p className="mt-3 text-sm text-[#5E5D59]">
          This musical message could not be found in the current archive.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Browse</span>
        </button>
      </section>
    );
  }

  const hasMp3Preview = Boolean(dedication.previewUrl);
  const effectiveDuration = durationSec > 0 ? durationSec : 30;
  const progressPct = isPlaying
    ? Math.min(100, (elapsedSec / effectiveDuration) * 100)
    : 0;

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/#song/${dedication.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:py-16">
      <button
        type="button"
        onClick={() => onNavigate('browse')}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#5E5D59] hover:text-[#141413] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Browse</span>
      </button>

      <article className="mt-6 rounded-2xl border border-[#E6E4DF] bg-white p-6 sm:p-10">
        <div className="flex items-center justify-between text-xs text-[#5E5D59]">
          <span>Spotify · {dedication.createdAtLabel}</span>
          <span className="font-mono">{dedication.id}</span>
        </div>

        <h1 className="mt-5 font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413]">
          To: {dedication.recipient}
        </h1>

        <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#2D2C2A] whitespace-pre-line">
          {dedication.message}
        </p>

        <p className="mt-5 text-sm text-[#5E5D59]">
          Dedicated by{' '}
          <span className="font-medium text-[#141413]">{dedication.sender}</span>
        </p>

        <div className="mt-8 border-t border-[#EEECE7] pt-6">
          {hasMp3Preview ? (
            <div>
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
                      <span>Play</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EAE7E0]">
                  <div
                    className="h-full bg-[#1E3A8A] transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="font-mono text-xs tabular-nums text-[#5E5D59]">
                  {isPlaying ? formatSeconds(elapsedSec) : '00:00'} /{' '}
                  {formatSeconds(effectiveDuration)}
                </span>
              </div>
            </div>
          ) : dedication.spotifyTrackId ? (
            <iframe
              title={`${dedication.songTitle} on Spotify`}
              src={`https://open.spotify.com/embed/track/${dedication.spotifyTrackId}?utm_source=generator`}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border-0"
            />
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEECE7] pt-5">
          <div className="flex flex-wrap items-center gap-4">
            {dedication.spotifyUrl && (
              <a
                href={dedication.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline"
              >
                <span>Open in Spotify</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {dedication.spotifyTrackId && (
              <button
                type="button"
                onClick={() =>
                  onReuseSong({
                    id: dedication.spotifyTrackId,
                    title: dedication.songTitle,
                    artist: dedication.artist,
                    coverImage: dedication.coverImage,
                    previewUrl: dedication.previewUrl,
                    spotifyUrl: dedication.spotifyUrl,
                  })
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413] hover:underline cursor-pointer"
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>Dedicate This Song</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 rounded-lg border border-[#DCD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Direct Link</span>
              </>
            )}
          </button>
        </div>
      </article>
    </section>
  );
}
